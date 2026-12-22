// middleware ตรวจบทบาท ใช้ต่อจาก verifyToken (verifyToken ใส่ req.user ไว้ให้แล้ว)
// ตัวอย่าง: allowRoles(['admin']) หรือ allowRoles(['admin', 'evaluator'])
function allowRoles(roles) {
  return function (req, res, next) {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ status: 'error', message: 'ไม่มีสิทธิ์ใช้งานส่วนนี้', data: null });
    }
    next(); // บทบาทอยู่ในรายชื่อ ไปทำงานใน route ต่อ
  };
}
 
module.exports = allowRoles;
