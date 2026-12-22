// ใส่ตารางและข้อมูลตั้งต้นลงฐานข้อมูลบน TiDB Cloud (รันครั้งเดียว)
// อ่านค่าการเชื่อมต่อจากไฟล์ .env.cloud
require('dotenv').config({ path: '.env.cloud' });
const fs = require('fs');
const mysql = require('mysql2/promise');
 
async function main() {
  console.log('กำลังเชื่อมต่อ ' + process.env.DB_HOST + ' ...');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    multipleStatements: true
  });
  console.log('เชื่อมต่อได้แล้ว');
 
  // ไฟล์หลัก: สร้างฐานข้อมูล evaluation_db ตารางทั้งหมด และข้อมูลตั้งต้น
  await conn.query(fs.readFileSync('database/evaluation_db.sql', 'utf8'));
  console.log('ใส่ไฟล์ evaluation_db.sql แล้ว');
 
  // ไฟล์แบบประเมิน (สัปดาห์ 10) ถ้ามีในโฟลเดอร์ database ก็ใส่ต่อ
  if (fs.existsSync('database/week10-forms.sql')) {
    await conn.query('USE evaluation_db');
    // ตัดบรรทัด ALTER TABLE ... AUTO_INCREMENT ออก เพราะตารางเพิ่งสร้างใหม่ ไม่ต้องตั้งเลขใหม่
    const forms = fs.readFileSync('database/week10-forms.sql', 'utf8').replace(/^ALTER TABLE .* AUTO_INCREMENT = 1;$/gm, '');
    await conn.query(forms);
    console.log('ใส่ไฟล์ week10-forms.sql แล้ว');
  }
 
  const [rows] = await conn.query('SELECT COUNT(*) AS n FROM evaluation_db.users');
  console.log('เสร็จแล้ว ในตาราง users มี ' + rows[0].n + ' คน');
  await conn.end();
}
 
main().catch((err) => {
  console.log('เกิดปัญหา: ' + err.message);
});