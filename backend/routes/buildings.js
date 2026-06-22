const express = require('express');
const db = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const buildings = db.prepare(`
    SELECT b.*, COUNT(d.id) as department_count
    FROM buildings b
    LEFT JOIN departments d ON d.building_id = b.id
    GROUP BY b.id
    ORDER BY b.id DESC
  `).all();
  res.json(buildings);
});

router.get('/:id', (req, res) => {
  const building = db.prepare('SELECT * FROM buildings WHERE id = ?').get(req.params.id);
  if (!building) {
    return res.status(404).json({ error: '楼宇不存在' });
  }
  res.json(building);
});

router.post('/', requireAdmin, (req, res) => {
  const { name, floors } = req.body;
  if (!name) {
    return res.status(400).json({ error: '楼宇名称不能为空' });
  }

  const result = db.prepare('INSERT INTO buildings (name, floors) VALUES (?, ?)').run(name, floors || 1);
  const building = db.prepare('SELECT * FROM buildings WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(building);
});

router.put('/:id', requireAdmin, (req, res) => {
  const building = db.prepare('SELECT * FROM buildings WHERE id = ?').get(req.params.id);
  if (!building) {
    return res.status(404).json({ error: '楼宇不存在' });
  }

  const { name, floors } = req.body;
  db.prepare('UPDATE buildings SET name = ?, floors = ? WHERE id = ?').run(
    name || building.name,
    floors !== undefined ? floors : building.floors,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM buildings WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const building = db.prepare('SELECT * FROM buildings WHERE id = ?').get(req.params.id);
  if (!building) {
    return res.status(404).json({ error: '楼宇不存在' });
  }

  const deptCount = db.prepare('SELECT COUNT(*) as count FROM departments WHERE building_id = ?').get(req.params.id).count;
  if (deptCount > 0) {
    return res.status(400).json({ error: '该楼宇下存在部门，无法删除' });
  }

  db.prepare('DELETE FROM buildings WHERE id = ?').run(req.params.id);
  res.json({ message: '楼宇已删除' });
});

module.exports = router;
