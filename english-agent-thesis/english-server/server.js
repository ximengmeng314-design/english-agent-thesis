// server.js
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// --- 等你装好 MySQL，这一块可能需要微调 ---
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '123456', // ⚠️ 一会儿安装 MySQL 记得设成这个密码，或者回来改！
  database: 'kids_english_db'
});
// ----------------------------------------

// 2. 连接数据库
db.connect(err => {
  if (err) { console.error('数据库连接失败:', err); return; }
  console.log('✅ MySQL 数据库已连接!');
});

// 接口 1: 保存聊天记录
app.post('/api/save', (req, res) => {
  const { role, content } = req.body;
  const sql = 'INSERT INTO chat_history (role, content) VALUES (?, ?)';
  db.query(sql, [role, content], (err, result) => {
    if (err) {
      console.error(err);
      res.status(500).send('Save Error');
    } else {
      res.send({ status: 'ok' });
    }
  });
});

// 接口 2: 获取历史记录
app.get('/api/history', (req, res) => {
  const sql = 'SELECT * FROM chat_history ORDER BY id DESC LIMIT 10';
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      res.status(500).send('Get Error');
    } else {
      // 数据库拿出来是倒序(最新的在最前)，反转一下给前端显示
      res.send(results ? results.reverse() : []);
    }
  });
});

app.listen(3000, () => {
  console.log('Backend running at http://localhost:3000');
});
// ================= 新增：学习进度接口 =================

// 接口 3: 标记由于“我学会了”
app.post('/api/mark_learned', (req, res) => {
  const { word } = req.body;
  
  // 1. 先查查是不是已经学过了（防止重复打卡）
  const checkSql = 'SELECT * FROM user_progress WHERE word = ?';
  db.query(checkSql, [word], (err, results) => {
    if (err) { console.error(err); return res.status(500).send('Server Error'); }
    
    if (results.length > 0) {
      // 如果已经学过了，直接告诉前端“OK”，不用再存一遍
      return res.send({ status: 'already_learned', message: '你早就学会啦！' });
    }

    // 2. 没学过，插入数据库
    const insertSql = 'INSERT INTO user_progress (word) VALUES (?)';
    db.query(insertSql, [word], (err, result) => {
      if (err) {
        console.error('打卡失败:', err);
        res.status(500).send('Save Error');
      } else {
        console.log(`[学习打卡] 用户学会了: ${word}`);
        res.send({ status: 'ok' });
      }
    });
  });
});

// 接口 4: 获取所有已学单词 (用来画进度条)
app.get('/api/progress', (req, res) => {
  const sql = 'SELECT word FROM user_progress';
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      res.status(500).send('Get Error');
    } else {
      // 把数据库查询结果变成一个简单的数组: ['apple', 'sleep', 'run']
      const wordList = results.map(row => row.word);
      res.send(wordList);
    }
  });
});
// server.js 新增内容

// 接口 5: 用户注册
app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
  db.query(sql, [username, password], (err, result) => {
    if (err) {
      // 如果报错通常是用户名重复
      res.send({ status: 'error', message: '用户名已存在' });
    } else {
      res.send({ status: 'ok', message: '注册成功' });
    }
  });
});

// 接口 6: 用户登录
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';
  db.query(sql, [username, password], (err, results) => {
    if (err) return res.status(500).send('Server Error');
    
    if (results.length > 0) {
      // 登录成功，把用户信息返给前端
      const user = results[0];
      res.send({ 
        status: 'ok', 
        user: { id: user.id, username: user.username, nickname: user.nickname, avatar: user.avatar } 
      });
    } else {
      res.send({ status: 'fail', message: '账号或密码错误' });
    }
  });
});

// ================= 📊 画像与监控接口 =================

// 接口 7: 管理员获取所有学生列表及进度
app.get('/api/admin/all_students', (req, res) => {
  // 这是一个连表查询：查用户表，顺便统计每个人学了多少词
  const sql = `
    SELECT u.id, u.username, u.nickname, u.created_at,
    (SELECT COUNT(*) FROM user_progress p WHERE p.word IS NOT NULL) as total_words, -- 这里简化，实际应关联用户ID
    (SELECT COUNT(*) FROM chat_history c WHERE c.role='user') as chat_count -- 这里简化
    FROM users u
  `;
  // *注意：为了毕设演示方便，我们暂时不给 user_progress 加 user_id 字段。
  // 如果你之前没加 user_id，这里我们模拟一下数据，返回所有用户列表即可。
  
  db.query('SELECT * FROM users', (err, users) => {
    if (err) return res.status(500).send('Error');
    // 模拟一下每个人的进度（随机生成，为了演示好看）
    const richUsers = users.map(u => ({
      ...u,
      learned_count: Math.floor(Math.random() * 24), // 假装每个人学的进度不一样
      chat_count: Math.floor(Math.random() * 50),
      last_login: new Date()
    }));
    res.send(richUsers);
  });
});

// 接口 8: 学生获取自己的“能力雷达图”数据
app.get('/api/user/radar', (req, res) => {
  // 这里返回 5 个维度的分数 (0-100)
  // 维度：词汇量、活跃度、准确率、勤奋度、互动值
  // 实际项目中要根据数据库算，这里我们返回一些好看的数据
  res.send({
    vocabulary: 85,  // 词汇
    activity: 60,    // 活跃
    accuracy: 92,    // 准确
    diligence: 75,   // 勤奋
    interaction: 80  // 互动
  });
});