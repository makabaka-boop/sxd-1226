const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdminOrReception } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { name, phone, company, page = 1, pageSize = 20 } = req.query;
  const offset = (page - 1) * pageSize;

  let sql = `
    SELECT v.*, COUNT(a.id) as appointment_count
    FROM visitors v
    LEFT JOIN appointments a ON a.visitor_id = v.id
    WHERE 1=1
  `;
  const params = [];

  if (name) {
    sql += ' AND v.name LIKE ?';
    params.push('%' + name + '%');
  }
  if (phone) {
    sql += ' AND v.phone LIKE ?';
    params.push('%' + phone + '%');
  }
  if (company) {
    sql += ' AND v.company LIKE ?';
    params.push('%' + company + '%');
  }

  sql += ' GROUP BY v.id ORDER BY v.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);

  const visitors = db.prepare(sql).all(...params);

  let countSql = 'SELECT COUNT(*) as total FROM visitors WHERE 1=1';
  const countParams = [];
  if (name) { countSql += ' AND name LIKE ?'; countParams.push('%' + name + '%'); }
  if (phone) { countSql += ' AND phone LIKE ?'; countParams.push('%' + phone + '%'); }
  if (company) { countSql += ' AND company LIKE ?'; countParams.push('%' + company + '%'); }
  const { total } = db.prepare(countSql).get(...countParams);

  res.json({
    data: visitors,
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize)
  });
});

router.get('/:id', (req, res) => {
  const visitor = db.prepare('SELECT * FROM visitors WHERE id = ?').get(req.params.id);
  if (!visitor) {
    return res.status(404).json({ error: '访客不存在' });
  }

  const appointments = db.prepare(`
    SELECT a.*, d.name as department_name, u.name as host_name, ts.start_time, ts.end_time
    FROM appointments a
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN users u ON a.host_id = u.id
    LEFT JOIN time_slots ts ON a.time_slot_id = ts.id
    WHERE a.visitor_id = ?
    ORDER BY a.appointment_date DESC, ts.start_time DESC
    LIMIT 10
  `).all(req.params.id);

  res.json({ ...visitor, recent_appointments: appointments });
});

router.post('/', requireAdminOrReception, (req, res) => {
  const { name, phone, id_card, company } = req.body;
  if (!name) {
    return res.status(400).json({ error: '访客姓名不能为空' });
  }

  const result = db.prepare(
    'INSERT INTO visitors (name, phone, id_card, company) VALUES (?, ?, ?, ?)'
  ).run(name, phone || null, id_card || null, company || null);

  const visitor = db.prepare('SELECT * FROM visitors WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(visitor);
});

router.put('/:id', requireAdminOrReception, (req, res) => {
  const visitor = db.prepare('SELECT * FROM visitors WHERE id = ?').get(req.params.id);
  if (!visitor) {
    return res.status(404).json({ error: '访客不存在' });
  }

  const { name, phone, id_card, company } = req.body;
  db.prepare(
    'UPDATE visitors SET name = ?, phone = ?, id_card = ?, company = ? WHERE id = ?'
  ).run(
    name || visitor.name,
    phone !== undefined ? phone : visitor.phone,
    id_card !== undefined ? id_card : visitor.id_card,
    company !== undefined ? company : visitor.company,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM visitors WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', requireAdminOrReception, (req, res) => {
  const visitor = db.prepare('SELECT * FROM visitors WHERE id = ?').get(req.params.id);
  if (!visitor) {
    return res.status(404).json({ error: '访客不存在' });
  }

  const count = db.prepare('SELECT COUNT(*) as count FROM appointments WHERE visitor_id = ?').get(req.params.id).count;
  if (count > 0) {
    return res.status(400).json({ error: '该访客存在预约记录，无法删除' });
  }

  db.prepare('DELETE FROM visitors WHERE id = ?').run(req.params.id);
  res.json({ message: '访客已删除' });
});

module.exports = router;
