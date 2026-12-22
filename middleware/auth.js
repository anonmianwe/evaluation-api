const jwt = require('jsonwebtoken');


// middleware ตรวจ token ก่อนเข้า route
// header ที่ส่งมา: Authorization: Bearer eyJhbGciOi...
function verifyToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header) {
    return res.status(401).json({ status: 'error', message: 'กรุณาเข้าสู่ระบบก่อน', data: null });
  }
 
  const token = header.split(' ')[1]; // ตัดคำว่า Bearer ออก เหลือแต่ token
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, role, iat, exp } ให้ route ใช้ต่อได้
    next(); // ผ่าน ไปทำงานใน route ต่อ
  } catch (err) {
    return res.status(401).json({ status: 'error', message: 'token ไม่ถูกต้องหรือหมดอายุ กรุณาเข้าสู่ระบบใหม่', data: null });
  }
}
 
module.exports = verifyToken;
