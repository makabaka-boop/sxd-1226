const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdminOrReception } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { type } = req.query;
  let sql = 'SELECT * FROM notification_templates WHERE 1=1';
  const params = [];
  if (type) {
    sql += ' AND type = ?';
    params.push(type);
  }
  sql += ' ORDER BY id DESC';
  const templates = db.prepare(sql).all(...params);
  res.json(templates);
});

router.get('/:id', (req, res) => {
  const template = db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(req.params.id);
  if (!template) {
    return res.status(404).json({ error: '通知模板不存在' });
  }
  res.json(template);
});

router.post('/', requireAdminOrReception, (req, res) => {
  const { name, content, type } = req.body;
  if (!name || !content || !type) {
    return res.status(400).json({ error: '缺少必填字段' });
  }

  const result = db.prepare(
    'INSERT INTO notification_templates (name, content, type) VALUES (?, ?, ?)'
  ).run(name, content, type);

  const template = db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(template);
});

router.put('/:id', requireAdminOrReception, (req, res) => {
  const template = db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(req.params.id);
  if (!template) {
    return res.status(404).json({ error: '通知模板不存在' });
  }

  const { name, content, type } = req.body;
  db.prepare(
    'UPDATE notification_templates SET name = ?, content = ?, type = ? WHERE id = ?'
  ).run(
    name || template.name,
    content || template.content,
    type || template.type,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', requireAdminOrReception, (req, res) => {
  const template = db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(req.params.id);
  if (!template) {
    return res.status(404).json({ error: '通知模板不存在' });
  }

  db.prepare('DELETE FROM notification_templates WHERE id = ?').run(req.params.id);
  res.json({ message: '通知模板已删除' });
});

module.exports = router;
