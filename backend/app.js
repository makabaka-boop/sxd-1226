require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const buildingRoutes = require('./routes/buildings');
const departmentRoutes = require('./routes/departments');
const visitorTypeRoutes = require('./routes/visitorTypes');
const timeSlotRoutes = require('./routes/timeSlots');
const verificationRuleRoutes = require('./routes/verificationRules');
const notificationTemplateRoutes = require('./routes/notificationTemplates');
const appointmentRoutes = require('./routes/appointments');
const visitorRoutes = require('./routes/visitors');
const exceptionRoutes = require('./routes/exceptions');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 8191;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/buildings', buildingRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/visitor-types', visitorTypeRoutes);
app.use('/api/time-slots', timeSlotRoutes);
app.use('/api/verification-rules', verificationRuleRoutes);
app.use('/api/notification-templates', notificationTemplateRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/visitors', visitorRoutes);
app.use('/api/exceptions', exceptionRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'API接口不存在' });
});

app.listen(PORT, () => {
  console.log(`访客管理系统后端服务器已启动`);
  console.log(`服务器地址: http://localhost:${PORT}`);
  console.log(`API健康检查: http://localhost:${PORT}/api/health`);
});
