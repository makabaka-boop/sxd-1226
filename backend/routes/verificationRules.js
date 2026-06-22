const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const rules = db.prepare('SELECT * FROM verification_rules ORDER BY id DESC').all();
  res.json(rules);
});

router.get('/:id', (req, res) => {
  const rule = db.prepare('SELECT * FROM verification_rules WHERE id = ?').get(req.params.id);
  if (!rule) {
    return res.status(404).json({ error: '核验规则不存在' });
  }
  res.json(rule);
});

router.post('/', requireAdmin, (req, res) => {
  const { rule_name, rule_value, description } = req.body;
  if (!rule_name || !rule_value) {
    return res.status(400).json({ error: '规则名称和值不能为空' });
  }

  const exists = db.prepare('SELECT id FROM verification_rules WHERE rule_name = ?').get(rule_name);
  if (exists) {
    return res.status(400).json({ error: '规则名称已存在' });
  }

  const result = db.prepare(
    'INSERT INTO verification_rules (rule_name, rule_value, description) VALUES (?, ?, ?)'
  ).run(rule_name, rule_value, description || null);

  const rule = db.prepare('SELECT * FROM verification_rules WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(rule);
});

router.put('/:id', requireAdmin, (req, res) => {
  const rule = db.prepare('SELECT * FROM verification_rules WHERE id = ?').get(req.params.id);
  if (!rule) {
    return res.status(404).json({ error: '核验规则不存在' });
  }

  const { rule_name, rule_value, description } = req.body;
  db.prepare(
    'UPDATE verification_rules SET rule_name = ?, rule_value = ?, description = ? WHERE id = ?'
  ).run(
    rule_name || rule.rule_name,
    rule_value || rule.rule_value,
    description !== undefined ? description : rule.description,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM verification_rules WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const rule = db.prepare('SELECT * FROM verification_rules WHERE id = ?').get(req.params.id);
  if (!rule) {
    return res.status(404).json({ error: '核验规则不存在' });
  }

  db.prepare('DELETE FROM verification_rules WHERE id = ?').run(req.params.id);
  res.json({ message: '核验规则已删除' });
});

module.exports = router;
