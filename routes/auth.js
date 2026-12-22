const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const verifyToken = require('../middleware/auth');

const router = express.Router();
 
// POST /api/auth/login เข้าสู่ระบบ body: { "email": "...", "password": "..." }
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
 
  // 1) ตรวจว่ากรอกครบ
  const errors = [];
  if (!email) {
    errors.push('กรุณากรอกอีเมล');
  }
  if (!password) {
    errors.push('กรุณากรอกรหัสผ่าน');
  }
  if (errors.length > 0) {
    return res.status(400).json({ status: 'error', message: 'ข้อมูลไม่ครบ ' + errors.length + ' ข้อ', data: errors });
  }
 
  // 2) หาบุคลากรจากอีเมล
  const [rows] = await db.query('SELECT id, full_name, email, role, password_hash FROM users WHERE email = ?', [email]);
  if (rows.length === 0) {
    return res.status(401).json({ status: 'error', message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง', data: null });
  }
  const user = rows[0];
 
  // 3) เทียบรหัสผ่านที่กรอก กับ hash ในฐานข้อมูล
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return res.status(401).json({ status: 'error', message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง', data: null });
  }
 
  // 4) สร้าง token เก็บ id กับ role ไว้ข้างใน ใช้ได้ 8 ชั่วโมง
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
 
  res.json({
    status: 'success',
    message: 'เข้าสู่ระบบแล้ว',
    data: {
      token: token,
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role }
    }
  });
});
// GET /api/auth/me ข้อมูลของคนที่เข้าสู่ระบบอยู่ (ทุกบทบาทดูได้)
router.get('/me', verifyToken, async (req, res) => {
  const [rows] = await db.query(
    'SELECT u.id, u.full_name, u.email, u.role, u.position, d.name AS department' +
    ' FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE u.id = ?',
    [req.user.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ status: 'error', message: 'ไม่พบบุคลากร', data: null });
  }
  res.json({ status: 'success', message: 'พบข้อมูล', data: rows[0] });
});

module.exports = router;