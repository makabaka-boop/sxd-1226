const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdminOrReception } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { is_available } = req.query;
  let sql = 'SELECT * FROM time_slots WHERE 1=1';
  const params = [];
  if (is_available !== undefined) {
    sql += ' AND is_available = ?';
    params.push(is_available ? 1 : 0);
  }
  sql += ' ORDER BY start_time ASC';
  const slots = db.prepare(sql).all(...params);
  res.json(slots);
});

router.get('/:id', (req, res) => {
  const slot = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(req.params.id);
  if (!slot) {
    return res.status(404).json({ error: '时段不存在' });
  }
  res.json(slot);
});

router.post('/', requireAdminOrReception, (req, res) => {
  const { start_time, end_time, is_available } = req.body;
  if (!start_time || !end_time) {
    return res.status(400).json({ error: '开始时间和结束时间不能为空' });
  }

  const result = db.prepare(
    'INSERT INTO time_slots (start_time, end_time, is_available) VALUES (?, ?, ?)'
  ).run(start_time, end_time, is_available !== undefined ? (is_available ? 1 : 0) : 1);

  const slot = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(slot);
});

router.put('/:id', requireAdminOrReception, (req, res) => {
  const slot = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(req.params.id);
  if (!slot) {
    return res.status(404).json({ error: '时段不存在' });
  }

  const { start_time, end_time, is_available } = req.body;
  db.prepare(
    'UPDATE time_slots SET start_time = ?, end_time = ?, is_available = ? WHERE id = ?'
  ).run(
    start_time || slot.start_time,
    end_time || slot.end_time,
    is_available !== undefined ? (is_available ? 1 : 0) : slot.is_available,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', requireAdminOrReception, (req, res) => {
  const slot = db.prepare('SELECT * FROM time_slots WHERE id = ?').get(req.params.id);
  if (!slot) {
    return res.status(404).json({ error: '时段不存在' });
  }

  const count = db.prepare('SELECT COUNT(*) as count FROM appointments WHERE time_slot_id = ?').get(req.params.id).count;
  if (count > 0) {
    return res.status(400).json({ error: '该时段下存在预约记录，无法删除' });
  }

  db.prepare('DELETE FROM time_slots WHERE id = ?').run(req.params.id);
  res.json({ message: '时段已删除' });
});

module.exports = router;
