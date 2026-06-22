const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdminOrReception } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { type, level, is_handled, appointment_id, page = 1, pageSize = 20 } = req.query;
  const offset = (page - 1) * pageSize;

  let sql = `
    SELECT e.*, a.appointment_date, a.status as appointment_status,
           v.name as visitor_name, u.name as handled_by_name
    FROM exceptions e
    LEFT JOIN appointments a ON e.appointment_id = a.id
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN users u ON e.handled_by = u.id
    WHERE 1=1
  `;
  const params = [];

  if (type) {
    sql += ' AND e.type = ?';
    params.push(type);
  }
  if (level) {
    sql += ' AND e.level = ?';
    params.push(level);
  }
  if (is_handled !== undefined) {
    sql += ' AND e.is_handled = ?';
    params.push(is_handled ? 1 : 0);
  }
  if (appointment_id) {
    sql += ' AND e.appointment_id = ?';
    params.push(appointment_id);
  }

  sql += ' ORDER BY e.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);

  const exceptions = db.prepare(sql).all(...params);

  let countSql = 'SELECT COUNT(*) as total FROM exceptions WHERE 1=1';
  const countParams = [];
  if (type) { countSql += ' AND type = ?'; countParams.push(type); }
  if (level) { countSql += ' AND level = ?'; countParams.push(level); }
  if (is_handled !== undefined) { countSql += ' AND is_handled = ?'; countParams.push(is_handled ? 1 : 0); }
  if (appointment_id) { countSql += ' AND appointment_id = ?'; countParams.push(appointment_id); }
  const { total } = db.prepare(countSql).get(...countParams);

  res.json({
    data: exceptions,
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize)
  });
});

router.get('/:id', (req, res) => {
  const exception = db.prepare(`
    SELECT e.*, a.appointment_date, a.status as appointment_status,
           v.name as visitor_name, u.name as handled_by_name
    FROM exceptions e
    LEFT JOIN appointments a ON e.appointment_id = a.id
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN users u ON e.handled_by = u.id
    WHERE e.id = ?
  `).get(req.params.id);

  if (!exception) {
    return res.status(404).json({ error: '异常记录不存在' });
  }
  res.json(exception);
});

router.post('/', requireAdminOrReception, (req, res) => {
  const { appointment_id, type, level, description } = req.body;
  if (!type) {
    return res.status(400).json({ error: '异常类型不能为空' });
  }

  if (!['late_arrival', 'companion_abnormal', 'missing_leave', 'department_congestion'].includes(type)) {
    return res.status(400).json({ error: '无效的异常类型' });
  }

  const result = db.prepare(
    'INSERT INTO exceptions (appointment_id, type, level, description) VALUES (?, ?, ?, ?)'
  ).run(
    appointment_id || null,
    type,
    level || 'warning',
    description || null
  );

  if (appointment_id) {
    db.prepare("UPDATE appointments SET status = 'exception_pending' WHERE id = ?").run(appointment_id);
  }

  const exception = db.prepare(`
    SELECT e.*, a.appointment_date, a.status as appointment_status,
           v.name as visitor_name
    FROM exceptions e
    LEFT JOIN appointments a ON e.appointment_id = a.id
    LEFT JOIN visitors v ON a.visitor_id = v.id
    WHERE e.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(exception);
});

router.put('/:id', requireAdminOrReception, (req, res) => {
  const exception = db.prepare('SELECT * FROM exceptions WHERE id = ?').get(req.params.id);
  if (!exception) {
    return res.status(404).json({ error: '异常记录不存在' });
  }

  const { type, level, description, is_handled } = req.body;

  if (type && !['late_arrival', 'companion_abnormal', 'missing_leave', 'department_congestion'].includes(type)) {
    return res.status(400).json({ error: '无效的异常类型' });
  }

  let sql = 'UPDATE exceptions SET ';
  const params = [];

  if (type !== undefined) { sql += 'type = ?, '; params.push(type); }
  if (level !== undefined) { sql += 'level = ?, '; params.push(level); }
  if (description !== undefined) { sql += 'description = ?, '; params.push(description); }
  if (is_handled !== undefined) {
    sql += 'is_handled = ?, handled_by = ?, handled_at = ?, ';
    params.push(is_handled ? 1 : 0, is_handled ? req.user.id : null, is_handled ? new Date().toISOString() : null);
  }

  sql = sql.slice(0, -2) + ' WHERE id = ?';
  params.push(req.params.id);

  db.prepare(sql).run(...params);

  const updated = db.prepare(`
    SELECT e.*, a.appointment_date, a.status as appointment_status,
           v.name as visitor_name, u.name as handled_by_name
    FROM exceptions e
    LEFT JOIN appointments a ON e.appointment_id = a.id
    LEFT JOIN visitors v ON a.visitor_id = v.id
    LEFT JOIN users u ON e.handled_by = u.id
    WHERE e.id = ?
  `).get(req.params.id);

  res.json(updated);
});

router.delete('/:id', requireAdminOrReception, (req, res) => {
  const exception = db.prepare('SELECT * FROM exceptions WHERE id = ?').get(req.params.id);
  if (!exception) {
    return res.status(404).json({ error: '异常记录不存在' });
  }

  db.prepare('DELETE FROM exceptions WHERE id = ?').run(req.params.id);
  res.json({ message: '异常记录已删除' });
});

module.exports = router;
