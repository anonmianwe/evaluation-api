const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');

const router = express.Router();
const VALID_ROLES = ['admin', 'evaluatee', 'evaluator'];

function validateUser({ full_name, email, role }, password, requirePassword = true) {
  const errors = [];

  if (typeof full_name !== 'string' || !full_name.trim()) {
    errors.push('กรุณากรอกชื่อ-สกุล');
  }
  if (typeof email !== 'string' || !email.includes('@')) {
    errors.push('อีเมลต้องมีเครื่องหมาย @');
  }
  if (requirePassword && (typeof password !== 'string' || password.length < 4)) {
    errors.push('รหัสผ่านต้องยาวอย่างน้อย 4 ตัว');
  }
  if (!VALID_ROLES.includes(role)) {
    errors.push('บทบาทต้องเป็น admin, evaluatee หรือ evaluator');
  }

  return errors;
}

function optionalId(value) {
  return value === '' || value === undefined || value === null ? null : value;
}

router.get('/:id', async (req, res) => {
  const [rows] = await db.query(
    'SELECT u.id, u.full_name, u.email, u.role, u.position, u.phone, u.department_id, u.academic_rank_id, d.name AS department' +
      ' FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE u.id = ?',
    [req.params.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({
      status: 'error',
      message: 'ไม่พบบุคลากร id ' + req.params.id,
      data: null
    });
  }
  return res.json({ status: 'success', message: 'พบข้อมูล', data: rows[0] });
});

router.post('/', async (req, res) => {
  const {
    full_name,
    email,
    password,
    role,
    department_id,
    academic_rank_id
  } = req.body || {};
  const errors = validateUser({ full_name, email, role }, password);

  if (errors.length > 0) {
    return res.status(400).json({
      status: 'error',
      message: 'ข้อมูลไม่ถูกต้อง ' + errors.length + ' ข้อ',
      data: errors
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const [result] = await db.query(
      'INSERT INTO users (full_name, email, password_hash, role, department_id, academic_rank_id) VALUES (?, ?, ?, ?, ?, ?)',
      [
        full_name.trim(),
        email.trim(),
        passwordHash,
        role,
        optionalId(department_id),
        optionalId(academic_rank_id)
      ]
    );
    return res.status(201).json({
      status: 'success',
      message: 'เพิ่มบุคลากรแล้ว',
      data: {
        id: result.insertId,
        full_name: full_name.trim(),
        email: email.trim(),
        role
      }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        status: 'error',
        message: 'อีเมล ' + email + ' มีในระบบแล้ว',
        data: null
      });
    }
    throw err;
  }
});

router.put('/:id', async (req, res) => {
  const {
    full_name,
    email,
    role,
    department_id,
    academic_rank_id
  } = req.body || {};
  const errors = validateUser({ full_name, email, role }, undefined, false);

  if (errors.length > 0) {
    return res.status(400).json({
      status: 'error',
      message: 'ข้อมูลไม่ถูกต้อง ' + errors.length + ' ข้อ',
      data: errors
    });
  }

  try {
    const [existingRows] = await db.query('SELECT id FROM users WHERE id = ?', [req.params.id]);
    if (existingRows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'ไม่พบบุคลากร id ' + req.params.id,
        data: null
      });
    }

    await db.query(
      'UPDATE users SET email = ?, full_name = ?, role = ?, department_id = ?, academic_rank_id = ? WHERE id = ?',
      [
        email.trim(),
        full_name.trim(),
        role,
        optionalId(department_id),
        optionalId(academic_rank_id),
        req.params.id
      ]
    );
    return res.json({
      status: 'success',
      message: 'แก้ไขบุคลากรแล้ว',
      data: {
        id: Number(req.params.id),
        full_name: full_name.trim(),
        email: email.trim(),
        role
      }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        status: 'error',
        message: 'อีเมล ' + email + ' มีในระบบแล้ว',
        data: null
      });
    }
    throw err;
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'ไม่พบบุคลากร id ' + req.params.id,
        data: null
      });
    }
    return res.json({ status: 'success', message: 'ลบบุคลากรแล้ว', data: null });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        status: 'error',
        message: 'ลบไม่ได้ บุคลากรนี้ยังมีข้อมูลการประเมินอยู่',
        data: null
      });
    }
    throw err;
  }
});

module.exports = router;
