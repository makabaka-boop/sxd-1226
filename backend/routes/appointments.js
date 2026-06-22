const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdminOrReception } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

function checkAndCreateException(appointmentId, type, description, level = 'warning') {
  const existing = db.prepare(
    'SELECT id FROM exceptions WHERE appointment_id = ? AND type = ? AND is_handled = 0'
  ).get(appointmentId, type);
  
  if (!existing) {
    db.prepare(
      'INSERT INTO exceptions (appointment_id, type, level, description) VALUES (?, ?, ?, ?)'
    ).run(appointmentId, type, level, description);
    
    db.prepare(
      "UPDATE appointments SET status = 'exception_pending' WHERE id = ?"
    ).run(appointmentId);
  }
}

function detectAbnormalities(appointmentId) {
  const appointment = db.prepare(`
    SELECT a.*, ts.start_time, ts.end_time, v.name as visitor_name
    FROM appointments a
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    LEFT JOIN visitors v ON a.visitor_id = v.id
    WHERE a.id = ?
  `).get(appointmentId);

  if (!appointment) return;

  const maxCompanionsRule = db.prepare("SELECT rule_value FROM verification_rules WHERE rule_name = 'max_companions'").get();
  const maxCompanions = maxCompanionsRule ? parseInt(maxCompanionsRule.rule_value) : 3;
  if (appointment.companion_count > maxCompanions) {
    checkAndCreateException(
      appointmentId,
      'companion_abnormal',
      `同行人数(${appointment.companion_count})超过最大限制(${maxCompanions})`,
      'warning'
    );
  }

  const maxDailyRule = db.prepare("SELECT rule_value FROM verification_rules WHERE rule_name = 'max_daily_appointments'").get();
  const maxDaily = maxDailyRule ? parseInt(maxDailyRule.rule_value) : 10;
  if (appointment.department_id) {
    const todayCount = db.prepare(`
      SELECT COUNT(*) as count FROM appointments 
      WHERE department_id = ? AND appointment_date = ? AND status != 'cancelled'
    `).get(appointment.department_id, appointment.appointment_date).count;
    
    if (todayCount > maxDaily) {
      checkAndCreateException(
        appointmentId,
        'department_congestion',
        `部门当日预约数(${todayCount})超过最大限制(${maxDaily})`,
        'warning'
      );
    }
  }
}

router.get('/', (req, res) => {
  const { 
    status, visitor_id, department_id, host_id, 
    appointment_date, start_date, end_date,
    page = 1, pageSize = 20 
  } = req.query;
  
  const offset = (page - 1) * pageSize;

  let sql = `
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    sql += ' AND a.status = ?';
    params.push(status);
  }
  if (visitor_id) {
    sql += ' AND a.visitor_id = ?';
    params.push(visitor_id);
  }
  if (department_id) {
    sql += ' AND a.department_id = ?';
    params.push(department_id);
  }
  if (host_id) {
    sql += ' AND a.host_id = ?';
    params.push(host_id);
  }
  if (appointment_date) {
    sql += ' AND a.appointment_date = ?';
    params.push(appointment_date);
  }
  if (start_date) {
    sql += ' AND a.appointment_date >= ?';
    params.push(start_date);
  }
  if (end_date) {
    sql += ' AND a.appointment_date <= ?';
    params.push(end_date);
  }

  sql += ' ORDER BY a.appointment_date DESC, ts.start_time ASC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);

  const appointments = db.prepare(sql).all(...params);

  let countSql = 'SELECT COUNT(*) as total FROM appointments a WHERE 1=1';
  const countParams = [];
  if (status) { countSql += ' AND a.status = ?'; countParams.push(status); }
  if (visitor_id) { countSql += ' AND a.visitor_id = ?'; countParams.push(visitor_id); }
  if (department_id) { countSql += ' AND a.department_id = ?'; countParams.push(department_id); }
  if (host_id) { countSql += ' AND a.host_id = ?'; countParams.push(host_id); }
  if (appointment_date) { countSql += ' AND a.appointment_date = ?'; countParams.push(appointment_date); }
  if (start_date) { countSql += ' AND a.appointment_date >= ?'; countParams.push(start_date); }
  if (end_date) { countSql += ' AND a.appointment_date <= ?'; countParams.push(end_date); }
  
  const { total } = db.prepare(countSql).get(...countParams);

  res.json({
    data: appointments,
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize)
  });
});

router.get('/:id', (req, res) => {
  const appointment = db.prepare(`
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.id_card as visitor_id_card, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.id = ?
  `).get(req.params.id);

  if (!appointment) {
    return res.status(404).json({ error: '预约不存在' });
  }
  res.json(appointment);
});

router.post('/', requireAdminOrReception, (req, res) => {
  const {
    visitor_id, visitor_type_id, department_id, host_id,
    appointment_date, time_slot_id, purpose, companion_count = 0,
    visitor_info
  } = req.body;

  if (!appointment_date) {
    return res.status(400).json({ error: '预约日期不能为空' });
  }

  let finalVisitorId = visitor_id;

  if (!finalVisitorId && visitor_info) {
    const { name, phone, id_card, company } = visitor_info;
    if (!name) {
      return res.status(400).json({ error: '访客姓名不能为空' });
    }

    let existingVisitor = null;
    if (phone) {
      existingVisitor = db.prepare('SELECT id FROM visitors WHERE phone = ?').get(phone);
    }
    if (!existingVisitor && id_card) {
      existingVisitor = db.prepare('SELECT id FROM visitors WHERE id_card = ?').get(id_card);
    }

    if (existingVisitor) {
      finalVisitorId = existingVisitor.id;
      db.prepare('UPDATE visitors SET name = ?, company = ? WHERE id = ?').run(name, company || null, finalVisitorId);
    } else {
      const result = db.prepare(
        'INSERT INTO visitors (name, phone, id_card, company) VALUES (?, ?, ?, ?)'
      ).run(name, phone || null, id_card || null, company || null);
      finalVisitorId = result.lastInsertRowid;
    }
  }

  if (!finalVisitorId) {
    return res.status(400).json({ error: '必须指定访客或提供访客信息' });
  }

  if (time_slot_id) {
    const duplicate = db.prepare(`
      SELECT id FROM appointments 
      WHERE visitor_id = ? AND appointment_date = ? AND time_slot_id = ? AND status != 'cancelled'
    `).get(finalVisitorId, appointment_date, time_slot_id);

    if (duplicate) {
      return res.status(400).json({ error: '该访客在同一日期和时段已有预约' });
    }
  }

  const insertAppt = db.prepare(`
    INSERT INTO appointments 
    (visitor_id, visitor_type_id, department_id, host_id, appointment_date, time_slot_id, purpose, companion_count, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')
  `);

  const result = insertAppt.run(
    finalVisitorId,
    visitor_type_id || null,
    department_id || null,
    host_id || null,
    appointment_date,
    time_slot_id || null,
    purpose || null,
    companion_count
  );

  detectAbnormalities(result.lastInsertRowid);

  const appointment = db.prepare(`
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(appointment);
});

router.put('/:id', requireAdminOrReception, (req, res) => {
  const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appointment) {
    return res.status(404).json({ error: '预约不存在' });
  }

  const {
    visitor_type_id, department_id, host_id,
    appointment_date, time_slot_id, purpose, companion_count, status
  } = req.body;

  if (status && !['pending_confirm', 'confirmed', 'pending_visit', 'visited', 'left', 'exception_pending', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: '无效的状态值' });
  }

  if (time_slot_id && appointment_date && (time_slot_id !== appointment.time_slot_id || appointment_date !== appointment.appointment_date)) {
    const duplicate = db.prepare(`
      SELECT id FROM appointments 
      WHERE visitor_id = ? AND appointment_date = ? AND time_slot_id = ? AND status != 'cancelled' AND id != ?
    `).get(appointment.visitor_id, appointment_date, time_slot_id, req.params.id);

    if (duplicate) {
      return res.status(400).json({ error: '该访客在同一日期和时段已有预约' });
    }
  }

  db.prepare(`
    UPDATE appointments SET 
      visitor_type_id = COALESCE(?, visitor_type_id),
      department_id = COALESCE(?, department_id),
      host_id = COALESCE(?, host_id),
      appointment_date = COALESCE(?, appointment_date),
      time_slot_id = COALESCE(?, time_slot_id),
      purpose = COALESCE(?, purpose),
      companion_count = COALESCE(?, companion_count),
      status = COALESCE(?, status)
    WHERE id = ?
  `).run(
    visitor_type_id !== undefined ? visitor_type_id : null,
    department_id !== undefined ? department_id : null,
    host_id !== undefined ? host_id : null,
    appointment_date !== undefined ? appointment_date : null,
    time_slot_id !== undefined ? time_slot_id : null,
    purpose !== undefined ? purpose : null,
    companion_count !== undefined ? companion_count : null,
    status !== undefined ? status : null,
    req.params.id
  );

  if (companion_count !== undefined || department_id !== undefined || appointment_date !== undefined) {
    detectAbnormalities(req.params.id);
  }

  const updated = db.prepare(`
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.id = ?
  `).get(req.params.id);

  res.json(updated);
});

router.post('/:id/check-in', requireAdminOrReception, (req, res) => {
  const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appointment) {
    return res.status(404).json({ error: '预约不存在' });
  }

  if (appointment.status === 'cancelled') {
    return res.status(400).json({ error: '该预约已取消' });
  }
  if (appointment.check_in_time) {
    return res.status(400).json({ error: '该预约已完成到访核验' });
  }

  const now = new Date().toISOString();

  if (appointment.time_slot_id) {
    const timeSlot = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(appointment.time_slot_id);
    if (timeSlot) {
      const lateThresholdRule = db.prepare("SELECT rule_value FROM verification_rules WHERE rule_name = 'late_arrival_threshold'").get();
      const lateThreshold = lateThresholdRule ? parseInt(lateThresholdRule.rule_value) : 30;
      
      const [apptHours, apptMinutes] = timeSlot.end_time.split(':').map(Number);
      const apptDate = new Date(appointment.appointment_date);
      apptDate.setHours(apptHours, apptMinutes, 0, 0);
      
      const checkInTime = new Date(now);
      const diffMinutes = (checkInTime - apptDate) / (1000 * 60);
      
      if (diffMinutes > lateThreshold) {
        checkAndCreateException(
          appointment.id,
          'late_arrival',
          `访客迟到${Math.floor(diffMinutes)}分钟，超过阈值${lateThreshold}分钟`,
          'warning'
        );
      }
    }
  }

  db.prepare(
    "UPDATE appointments SET check_in_time = ?, status = 'visited' WHERE id = ?"
  ).run(now, req.params.id);

  const updated = db.prepare(`
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.id = ?
  `).get(req.params.id);

  res.json(updated);
});

router.post('/:id/check-out', requireAdminOrReception, (req, res) => {
  const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appointment) {
    return res.status(404).json({ error: '预约不存在' });
  }

  if (!appointment.check_in_time) {
    return res.status(400).json({ error: '该预约尚未完成到访核验' });
  }
  if (appointment.check_out_time) {
    return res.status(400).json({ error: '该预约已完成离场确认' });
  }

  const now = new Date().toISOString();

  db.prepare(
    "UPDATE appointments SET check_out_time = ?, status = 'left' WHERE id = ?"
  ).run(now, req.params.id);

  db.prepare(
    'UPDATE exceptions SET is_handled = 1, handled_by = ?, handled_at = ? WHERE appointment_id = ? AND type = ? AND is_handled = 0'
  ).run(req.user.id, now, req.params.id, 'missing_leave');

  const updated = db.prepare(`
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.id = ?
  `).get(req.params.id);

  res.json(updated);
});

router.post('/:id/reschedule', requireAdminOrReception, (req, res) => {
  const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appointment) {
    return res.status(404).json({ error: '预约不存在' });
  }

  if (appointment.status === 'cancelled') {
    return res.status(400).json({ error: '该预约已取消' });
  }
  if (appointment.check_in_time) {
    return res.status(400).json({ error: '已到访的预约不能改期' });
  }

  const { appointment_date, time_slot_id } = req.body;
  if (!appointment_date && !time_slot_id) {
    return res.status(400).json({ error: '必须提供新的预约日期或时段' });
  }

  const finalDate = appointment_date || appointment.appointment_date;
  const finalSlot = time_slot_id || appointment.time_slot_id;

  if (finalSlot) {
    const duplicate = db.prepare(`
      SELECT id FROM appointments 
      WHERE visitor_id = ? AND appointment_date = ? AND time_slot_id = ? AND status != 'cancelled' AND id != ?
    `).get(appointment.visitor_id, finalDate, finalSlot, req.params.id);

    if (duplicate) {
      return res.status(400).json({ error: '该访客在同一日期和时段已有预约' });
    }
  }

  db.prepare(
    'UPDATE appointments SET appointment_date = ?, time_slot_id = ?, status = ? WHERE id = ?'
  ).run(finalDate, finalSlot, appointment.status === 'exception_pending' ? appointment.status : 'confirmed', req.params.id);

  detectAbnormalities(req.params.id);

  const updated = db.prepare(`
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.id = ?
  `).get(req.params.id);

  res.json(updated);
});

router.post('/:id/cancel', (req, res) => {
  const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appointment) {
    return res.status(404).json({ error: '预约不存在' });
  }

  if (appointment.status === 'cancelled') {
    return res.status(400).json({ error: '该预约已取消' });
  }

  db.prepare("UPDATE appointments SET status = 'cancelled' WHERE id = ?").run(req.params.id);

  const updated = db.prepare(`
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.id = ?
  `).get(req.params.id);

  res.json(updated);
});

module.exports = router;
