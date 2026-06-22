const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdminOrReception } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { building_id } = req.query;
  let sql = `
    SELECT d.*, b.name as building_name, COUNT(u.id) as user_count
    FROM departments d
    LEFT JOIN buildings b ON d.building_id = b.id
    LEFT JOIN users u ON u.department_id = d.id
    WHERE 1=1
  `;
  const params = [];
  if (building_id) {
    sql += ' AND d.building_id = ?';
    params.push(building_id);
  }
  sql += ' GROUP BY d.id ORDER BY d.id DESC';
  const departments = db.prepare(sql).all(...params);
  res.json(departments);
});

router.get('/:id', (req, res) => {
  const department = db.prepare(`
    SELECT d.*, b.name as building_name
    FROM departments d
    LEFT JOIN buildings b ON d.building_id = b.id
    WHERE d.id = ?
  `).get(req.params.id);
  if (!department) {
    return res.status(404).json({ error: '部门不存在' });
  }
  res.json(department);
});

router.post('/', requireAdminOrReception, (req, res) => {
  const { name, building_id, manager } = req.body;
  if (!name) {
    return res.status(400).json({ error: '部门名称不能为空' });
  }

  const result = db.prepare(
    'INSERT INTO departments (name, building_id, manager) VALUES (?, ?, ?)'
  ).run(name, building_id || null, manager || null);

  const department = db.prepare('SELECT * FROM departments WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(department);
});

router.put('/:id', requireAdminOrReception, (req, res) => {
  const department = db.prepare('SELECT * FROM departments WHERE id = ?').get(req.params.id);
  if (!department) {
    return res.status(404).json({ error: '部门不存在' });
  }

  const { name, building_id, manager } = req.body;
  db.prepare(
    'UPDATE departments SET name = ?, building_id = ?, manager = ? WHERE id = ?'
  ).run(
    name || department.name,
    building_id !== undefined ? building_id : department.building_id,
    manager !== undefined ? manager : department.manager,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM departments WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', requireAdminOrReception, (req, res) => {
  const department = db.prepare('SELECT * FROM departments WHERE id = ?').get(req.params.id);
  if (!department) {
    return res.status(404).json({ error: '部门不存在' });
  }

  const userCount = db.prepare('SELECT COUNT(*) as count FROM users WHERE department_id = ?').get(req.params.id).count;
  const apptCount = db.prepare('SELECT COUNT(*) as count FROM appointments WHERE department_id = ?').get(req.params.id).count;
  if (userCount > 0 || apptCount > 0) {
    return res.status(400).json({ error: '该部门下存在关联数据，无法删除' });
  }

  db.prepare('DELETE FROM departments WHERE id = ?').run(req.params.id);
  res.json({ message: '部门已删除' });
});

module.exports = router;
