const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { role, department_id, page = 1, pageSize = 20 } = req.query;
  const offset = (page - 1) * pageSize;

  let sql = 'SELECT u.id, u.username, u.role, u.name, u.department_id, d.name as department_name, u.created_at FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE 1=1';
  const params = [];

  if (role) {
    sql += ' AND u.role = ?';
    params.push(role);
  }
  if (department_id) {
    sql += ' AND u.department_id = ?';
    params.push(department_id);
  }

  sql += ' ORDER BY u.id DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);

  const users = db.prepare(sql).all(...params);

  let countSql = 'SELECT COUNT(*) as total FROM users WHERE 1=1';
  const countParams = [];
  if (role) {
    countSql += ' AND role = ?';
    countParams.push(role);
  }
  if (department_id) {
    countSql += ' AND department_id = ?';
    countParams.push(department_id);
  }
  const { total } = db.prepare(countSql).get(...countParams);

  res.json({
    data: users,
    total,
    page: parseInt(page),
    pageSize: parseInt(pageSize)
  });
});

router.get('/hosts', (req, res) => {
  const hosts = db.prepare(
    `SELECT u.id, u.name, u.department_id, d.name as department_name 
     FROM users u 
     LEFT JOIN departments d ON u.department_id = d.id 
     WHERE u.role = 'host'
     ORDER BY u.name`
  ).all();
  res.json(hosts);
});

router.get('/:id', (req, res) => {
  const user = db.prepare(
    'SELECT id, username, role, name, department_id, created_at FROM users WHERE id = ?'
  ).get(req.params.id);

  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }
  res.json(user);
});

router.post('/', requireAdmin, (req, res) => {
  const { username, password, role, name, department_id } = req.body;

  if (!username || !password || !role || !name) {
    return res.status(400).json({ error: '缺少必填字段' });
  }

  if (!['admin', 'reception', 'host'].includes(role)) {
    return res.status(400).json({ error: '无效的角色类型' });
  }

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) {
    return res.status(400).json({ error: '用户名已存在' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);

  const result = db.prepare(
    'INSERT INTO users (username, password, role, name, department_id) VALUES (?, ?, ?, ?, ?)'
  ).run(username, hashedPassword, role, name, department_id || null);

  const user = db.prepare(
    'SELECT id, username, role, name, department_id, created_at FROM users WHERE id = ?'
  ).get(result.lastInsertRowid);

  res.status(201).json(user);
});

router.put('/:id', requireAdmin, (req, res) => {
  const { role, name, department_id, password } = req.body;

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  let sql = 'UPDATE users SET ';
  const params = [];

  if (role !== undefined) {
    if (!['admin', 'reception', 'host'].includes(role)) {
      return res.status(400).json({ error: '无效的角色类型' });
    }
    sql += 'role = ?, ';
    params.push(role);
  }
  if (name !== undefined) {
    sql += 'name = ?, ';
    params.push(name);
  }
  if (department_id !== undefined) {
    sql += 'department_id = ?, ';
    params.push(department_id);
  }
  if (password !== undefined) {
    sql += 'password = ?, ';
    params.push(bcrypt.hashSync(password, 10));
  }

  sql = sql.slice(0, -2) + ' WHERE id = ?';
  params.push(req.params.id);

  db.prepare(sql).run(...params);

  const updatedUser = db.prepare(
    'SELECT id, username, role, name, department_id, created_at FROM users WHERE id = ?'
  ).get(req.params.id);

  res.json(updatedUser);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  if (user.username === 'admin') {
    return res.status(400).json({ error: '不能删除默认管理员账户' });
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ message: '用户已删除' });
});

module.exports = router;
