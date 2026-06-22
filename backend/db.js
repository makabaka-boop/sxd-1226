const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'visitor.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'reception', 'host')),
      name TEXT NOT NULL,
      department_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS visitors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      id_card TEXT,
      company TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS buildings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      floors INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      building_id INTEGER,
      manager TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (building_id) REFERENCES buildings(id)
    );

    CREATE TABLE IF NOT EXISTS visitor_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS time_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      is_available INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS verification_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rule_name TEXT NOT NULL,
      rule_value TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notification_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_id INTEGER NOT NULL,
      visitor_type_id INTEGER,
      department_id INTEGER,
      host_id INTEGER,
      appointment_date TEXT NOT NULL,
      time_slot_id INTEGER,
      purpose TEXT,
      companion_count INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending_confirm' CHECK(status IN ('pending_confirm', 'confirmed', 'pending_visit', 'visited', 'left', 'exception_pending', 'cancelled')),
      check_in_time DATETIME,
      check_out_time DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (visitor_id) REFERENCES visitors(id),
      FOREIGN KEY (visitor_type_id) REFERENCES visitor_types(id),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (host_id) REFERENCES users(id),
      FOREIGN KEY (time_slot_id) REFERENCES time_slots(id)
    );

    CREATE TABLE IF NOT EXISTS exceptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER,
      type TEXT NOT NULL CHECK(type IN ('late_arrival', 'companion_abnormal', 'missing_leave', 'department_congestion')),
      level TEXT DEFAULT 'warning' CHECK(level IN ('info', 'warning', 'critical')),
      description TEXT,
      is_handled INTEGER DEFAULT 0,
      handled_by INTEGER,
      handled_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id),
      FOREIGN KEY (handled_by) REFERENCES users(id)
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount === 0) {
    const hashedAdmin = bcrypt.hashSync('admin123', 10);
    const hashedReception = bcrypt.hashSync('reception123', 10);
    const hashedHost = bcrypt.hashSync('host123', 10);

    const insertUser = db.prepare(`
      INSERT INTO users (username, password, role, name, department_id)
      VALUES (?, ?, ?, ?, ?)
    `);

    const building = db.prepare('INSERT INTO buildings (name, floors) VALUES (?, ?)').run('总部大楼', 10);
    const buildingId = building.lastInsertRowid;

    const dept = db.prepare('INSERT INTO departments (name, building_id, manager) VALUES (?, ?, ?)').run('技术部', buildingId, '张经理');
    const deptId = dept.lastInsertRowid;

    insertUser.run('admin', hashedAdmin, 'admin', '系统管理员', null);
    insertUser.run('reception', hashedReception, 'reception', '前台接待', null);
    insertUser.run('host', hashedHost, 'host', '李接待', deptId);
  }

  const buildingCount = db.prepare('SELECT COUNT(*) as count FROM buildings').get().count;
  if (buildingCount === 0) {
    db.prepare('INSERT INTO buildings (name, floors) VALUES (?, ?)').run('研发大楼', 8);
    db.prepare('INSERT INTO buildings (name, floors) VALUES (?, ?)').run('行政大楼', 5);
  }

  const deptCount = db.prepare('SELECT COUNT(*) as count FROM departments').get().count;
  if (deptCount === 0) {
    const buildings = db.prepare('SELECT id FROM buildings').all();
    if (buildings.length > 0) {
      const bid = buildings[0].id;
      db.prepare('INSERT INTO departments (name, building_id, manager) VALUES (?, ?, ?)').run('市场部', bid, '王经理');
      db.prepare('INSERT INTO departments (name, building_id, manager) VALUES (?, ?, ?)').run('人事部', bid, '赵经理');
      db.prepare('INSERT INTO departments (name, building_id, manager) VALUES (?, ?, ?)').run('财务部', bid, '钱经理');
    }
  }

  const vtCount = db.prepare('SELECT COUNT(*) as count FROM visitor_types').get().count;
  if (vtCount === 0) {
    db.prepare('INSERT INTO visitor_types (name, description) VALUES (?, ?)').run('商务访问', '商务洽谈、合作交流');
    db.prepare('INSERT INTO visitor_types (name, description) VALUES (?, ?)').run('面试', '招聘面试');
    db.prepare('INSERT INTO visitor_types (name, description) VALUES (?, ?)').run('参观', '公司参观考察');
    db.prepare('INSERT INTO visitor_types (name, description) VALUES (?, ?)').run('送货/快递', '物流配送');
    db.prepare('INSERT INTO visitor_types (name, description) VALUES (?, ?)').run('其他', '其他类型访客');
  }

  const tsCount = db.prepare('SELECT COUNT(*) as count FROM time_slots').get().count;
  if (tsCount === 0) {
    const slots = [
      ['09:00', '10:00'],
      ['10:00', '11:00'],
      ['11:00', '12:00'],
      ['14:00', '15:00'],
      ['15:00', '16:00'],
      ['16:00', '17:00'],
      ['17:00', '18:00']
    ];
    const insertSlot = db.prepare('INSERT INTO time_slots (start_time, end_time, is_available) VALUES (?, ?, 1)');
    slots.forEach(([start, end]) => insertSlot.run(start, end));
  }

  const vrCount = db.prepare('SELECT COUNT(*) as count FROM verification_rules').get().count;
  if (vrCount === 0) {
    db.prepare('INSERT INTO verification_rules (rule_name, rule_value, description) VALUES (?, ?, ?)').run('max_companions', '3', '最大同行人数');
    db.prepare('INSERT INTO verification_rules (rule_name, rule_value, description) VALUES (?, ?, ?)').run('max_daily_appointments', '10', '部门每日最大预约数');
    db.prepare('INSERT INTO verification_rules (rule_name, rule_value, description) VALUES (?, ?, ?)').run('late_arrival_threshold', '30', '迟到阈值（分钟）');
    db.prepare('INSERT INTO verification_rules (rule_name, rule_value, description) VALUES (?, ?, ?)').run('require_id_card', 'true', '是否需要身份证');
  }

  const ntCount = db.prepare('SELECT COUNT(*) as count FROM notification_templates').get().count;
  if (ntCount === 0) {
    db.prepare('INSERT INTO notification_templates (name, content, type) VALUES (?, ?, ?)').run('预约确认', '您好，{visitorName}，您的预约已确认，时间：{date} {time}，接待人：{hostName}', 'sms');
    db.prepare('INSERT INTO notification_templates (name, content, type) VALUES (?, ?, ?)').run('到访提醒', '{hostName}，您的访客{visitorName}即将到达，请做好接待准备', 'email');
    db.prepare('INSERT INTO notification_templates (name, content, type) VALUES (?, ?, ?)').run('异常告警', '【异常告警】预约ID: {appointmentId}，类型：{exceptionType}，请及时处理', 'system');
  }
}

initDatabase();

module.exports = db;
