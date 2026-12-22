const mysql = require('mysql2/promise');

// กลุ่มการเชื่อมต่อ (pool) ไปที่ MySQL ค่าทั้งหมดอ่านจากไฟล์ .env
const port = Number(process.env.DB_PORT || 3306);
if (![3306, 3307, 4000].includes(port)) {
  throw new Error('DB_PORT must be 3306, 3307, or 4000');
}

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // ฐานข้อมูลบน TiDB Cloud ต้องเชื่อมต่อแบบเข้ารหัส (SSL) ส่วน XAMPP ในเครื่องไม่ต้อง
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined
});

module.exports = db;
