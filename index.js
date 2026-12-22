require('dotenv').config();
const express = require('express');
const authRouter = require('./routes/auth.js');
const departmentRouter = require('./routes/departments');
const userRouter = require('./routes/users');
const academicRankRouter = require('./routes/academicRanks');

const app = express();
app.use(express.json());
app.use(express.static('public'));

app.use('/api/auth', authRouter);
app.use('/api/departments', departmentRouter);
app.use('/api/users', userRouter);
app.use('/api/academic-ranks', academicRankRouter);


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('เซิร์ฟเวอร์ทำงานที่พอร์ต ' + PORT);
});
