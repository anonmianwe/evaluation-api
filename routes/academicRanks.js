const express = require('express');
const db = require('../db');
const verifyToken = require('../middleware/auth');
const allowRoles = require('../middleware/role');

const router = express.Router();
 
// GET /api/academic-ranks รายชื่อวิทยฐานะ เรียงตามลำดับ
router.get('/', async (req, res) => {
  const [rows] = await db.query('SELECT id, name, sort_order FROM academic_ranks ORDER BY sort_order');
  res.json({ status: 'success', message: 'พบ 0.' + rows.length + ' วิทยฐานะ', data: rows });
});
 
// POST /api/academic-ranks เพิ่มวิทยฐานะ body: { "name": "...", "sort_order": 7 }
router.post('/', verifyToken, allowRoles(['admin']), async (req, res) => {

  const { name, sort_order } = req.body || {};
 
  // 1) ตรวจข้อมูล เก็บข้อผิดทุกข้อไว้ใน errors
  const errors = [];
  if (!name) {
    errors.push('กรุณากรอกชื่อวิทยฐานะ');
  }
  if (!Number.isInteger(Number(sort_order)) || Number(sort_order) < 1) {
    errors.push('ลำดับต้องเป็นเลขจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
  }
  if (Number(sort_order) > 20) {
    errors.push('ลำดับต้องไม่เกิน 20');
  }
  if (errors.length > 0) {
    return res.status(400).json({ status: 'error', message: 'ข้อมูลไม่ถูกต้อง ' + errors.length + ' ข้อ', data: errors });
  }
 
  // 2) บันทึก ถ้าชื่อซ้ำตอบว่าข้อมูลซ้ำ
  try {
    const [result] = await db.query('INSERT INTO academic_ranks (name, sort_order) VALUES (?, ?)', [name, sort_order]);
    res.status(201).json({
      status: 'success',
      message: 'เพิ่มวิทยฐานะแล้ว',
      data: { id: result.insertId, name: name, sort_order: Number(sort_order) }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ status: 'error', message: 'มีวิทยฐานะชื่อ ' + name + ' แล้ว', data: null });
    }
    throw err;
  }
});

// PUT /api/academic-ranks/:id แก้ไขวิทยฐานะ
router.put('/:id', verifyToken, allowRoles(['admin']), async (req, res) => {
  const id = req.params.id;
  const { name, sort_order } = req.body || {};

  const errors = [];
  if (!name) {
    errors.push('กรุณากรอกชื่อวิทยฐานะ');
  }
  if (!Number.isInteger(Number(sort_order)) || Number(sort_order) < 1) {
    errors.push('ลำดับต้องเป็นเลขจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
  }
  if (Number(sort_order) > 20) {
    errors.push('ลำดับต้องไม่เกิน 20');
  }
  if (errors.length > 0) {
    return res.status(400).json({ status: 'error', message: 'ข้อมูลไม่ถูกต้อง ' + errors.length + ' ข้อ', data: errors });
  }

  try {
    const [result] = await db.query(
      'UPDATE academic_ranks SET name = ?, sort_order = ? WHERE id = ?',
      [name, sort_order, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'ไม่พบวิทยฐานะ id ' + id, data: null });
    }
    return res.json({
      status: 'success',
      message: 'แก้ไขวิทยฐานะแล้ว',
      data: { id: Number(id), name: name, sort_order: Number(sort_order) }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ status: 'error', message: 'มีวิทยฐานะชื่อ ' + name + ' แล้ว', data: null });
    }
    throw err;
  }
});

// DELETE /api/academic-ranks/:id ลบวิทยฐานะ
router.delete('/:id', verifyToken, allowRoles(['admin']), async (req, res) => {
  const id = req.params.id;

  try {
    const [result] = await db.query(
      'DELETE FROM academic_ranks WHERE id = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'ไม่พบวิทยฐานะ id ' + id, data: null });
    }
    return res.json({ status: 'success', message: 'ลบวิทยฐานะแล้ว', data: null });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        status: 'error',
        message: 'ลบไม่ได้ ยังมีบุคลากรหรือแบบประเมินใช้วิทยฐานะนี้อยู่',
        data: null
      });
    }
    throw err;
  }
});
 
module.exports = router;
