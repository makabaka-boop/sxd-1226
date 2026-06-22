const express = require('express');
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/stats', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const startDate = sevenDaysAgo.toISOString().split('T')[0];

  const totalAppointments = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status != 'cancelled'").get().count;
  const todayAppointments = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE appointment_date = ? AND status != 'cancelled'").get(today).count;
  const todayVisited = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE appointment_date = ? AND check_in_time IS NOT NULL").get(today).count;
  const pendingConfirm = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'pending_confirm'").get().count;
  const pendingCheckIn = db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'confirmed' OR status = 'pending_visit'").get().count;
  const pendingExceptions = db.prepare("SELECT COUNT(*) as count FROM exceptions WHERE is_handled = 0").get().count;

  const visitTrend = db.prepare(`
    SELECT appointment_date as date, 
           COUNT(*) as total,
           SUM(CASE WHEN check_in_time IS NOT NULL THEN 1 ELSE 0 END) as visited
    FROM appointments
    WHERE appointment_date >= ? AND appointment_date <= ? AND status != 'cancelled'
    GROUP BY appointment_date
    ORDER BY appointment_date ASC
  `).all(startDate, today);

  const dates = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }

  const fullTrend = dates.map(date => {
    const found = visitTrend.find(v => v.date === date);
    return {
      date,
      total: found ? found.total : 0,
      visited: found ? found.visited : 0
    };
  });

  const pendingCheckIns = db.prepare(`
    SELECT a.*, v.name as visitor_name, v.phone as visitor_phone, v.company as visitor_company,
           vt.name as visitor_type_name, d.name as department_name,
           u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN visitor_types vt ON a.visitor_type_id = vt.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.appointment_date = ? AND a.status IN ('confirmed', 'pending_visit') AND a.check_in_time IS NULL
    ORDER BY ts.start_time ASC
    LIMIT 10
  `).all(today);

  const exceptionReasons = db.prepare(`
    SELECT type, COUNT(*) as count
    FROM exceptions
    WHERE created_at >= ?
    GROUP BY type
    ORDER BY count DESC
  `).all(startDate);

  const exceptionTypeMap = {
    'late_arrival': '过时未到',
    'companion_abnormal': '同行人数异常',
    'missing_leave': '离场缺失',
    'department_congestion': '部门高峰拥堵'
  };

  const formattedExceptionReasons = exceptionReasons.map(e => ({
    type: e.type,
    name: exceptionTypeMap[e.type] || e.type,
    count: e.count
  }));

  const departmentLoad = db.prepare(`
    SELECT d.id, d.name, 
           COUNT(a.id) as total,
           SUM(CASE WHEN a.check_in_time IS NOT NULL THEN 1 ELSE 0 END) as visited
    FROM departments d
    LEFT JOIN appointments a ON a.department_id = d.id AND a.appointment_date >= ? AND a.appointment_date <= ? AND a.status != 'cancelled'
    GROUP BY d.id, d.name
    ORDER BY total DESC
    LIMIT 10
  `).all(startDate, today);

  res.json({
    summary: {
      totalAppointments,
      todayAppointments,
      todayVisited,
      pendingConfirm,
      pendingCheckIn,
      pendingExceptions
    },
    visitTrend: fullTrend,
    pendingCheckIns,
    exceptionReasons: formattedExceptionReasons,
    departmentLoad
  });
});

module.exports = router;
