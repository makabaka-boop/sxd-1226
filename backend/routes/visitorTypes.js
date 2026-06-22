const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdminOrReception } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const types = db.prepare('SELECT * FROM visitor_types ORDER BY id DESC').all();
  res.json(types);
});

router.get('/:id', (req, res) => {
  const type = db.prepare('SELECT * FROM visitor_types WHERE id = ?').get(req.params.id);
  if (!type) {
    return res.status(404).json({ error: '访客类型不存在' });
  }
  res.json(type);
});

router.post('/', requireAdminOrReception, (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: '类型名称不能为空' });
  }

  const result = db.prepare('INSERT INTO visitor_types (name, description) VALUES (?, ?)').run(name, description || null);
  const type = db.prepare('SELECT * FROM visitor_types WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(type);
});

router.put('/:id', requireAdminOrReception, (req, res) => {
  const type = db.prepare('SELECT * FROM visitor_types WHERE id = ?').get(req.params.id);
  if (!type) {
    return res.status(404).json({ error: '访客类型不存在' });
  }

  const { name, description } = req.body;
  db.prepare('UPDATE visitor_types SET name = ?, description = ? WHERE id = ?').run(
    name || type.name,
    description !== undefined ? description : type.description,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM visitor_types WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', requireAdminOrReception, (req, res) => {
  const type = db.prepare('SELECT * FROM visitor_types WHERE id = ?').get(req.params.id);
  if (!type) {
    return res.status(404).json({ error: '访客类型不存在' });
  }

  const count = db.prepare('SELECT COUNT(*) as count FROM appointments WHERE visitor_type_id = ?').get(req.params.id).count;
  if (count > 0) {
    return res.status(400).json({ error: '该类型下存在预约记录，无法删除' });
  }

  db.prepare('DELETE FROM visitor_types WHERE id = ?').run(req.params.id);
  res.json({ message: '访客类型已删除' });
});

module.exports = router;
