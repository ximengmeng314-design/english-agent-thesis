const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ⚠️ Database Connection Pool (Better stability than createConnection)
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '123456', // ⚠️ Verify your password
  database: 'kids_english_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Check connection (optional, just for logging)
db.getConnection((err, connection) => {
  if (err) {
    console.error('❌ Database connection failed:', err);
  } else {
    console.log('✅ MySQL Database connected!');
    connection.release();
  }
});

// ================= Core Business APIs =================

// 1. Save Chat
app.post('/api/save', (req, res) => {
  const { userId, role, content } = req.body;
  if (!userId) return res.status(400).send({ status: 'error', message: 'Missing userId' });

  const sql = 'INSERT INTO chat_history (user_id, role, content) VALUES (?, ?, ?)';
  db.query(sql, [userId, role, content], (err) => {
    if (err) {
      console.error("Save chat error:", err);
      res.status(500).send('Error');
    } else {
      res.send({ status: 'ok' });
    }
  });
});

// 2. Get History
app.get('/api/history', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).send({ status: 'error', message: 'Missing userId' });

  const sql = 'SELECT * FROM chat_history WHERE user_id = ? ORDER BY created_at ASC';
  db.query(sql, [userId], (err, results) => {
    if (err) res.status(500).send('Error');
    else res.send(results);
  });
});

// 3. Mark Learned (Log logic updated)
app.post('/api/mark_learned', (req, res) => {
  const { userId, word } = req.body;
  if (!userId) return res.status(400).send({ status: 'error', message: 'Not logged in' });

  const checkSql = 'SELECT * FROM user_progress WHERE user_id = ? AND word = ?';
  db.query(checkSql, [userId, word], (err, results) => {
    if (err) return res.status(500).send(err);
    if (results.length > 0) return res.send({ status: 'already_learned' });

    const insertSql = 'INSERT INTO user_progress (user_id, word) VALUES (?, ?)';
    db.query(insertSql, [userId, word], (err) => {
      if (err) return res.status(500).send(err);

      // Log activity (Non-blocking)
      const logSql = 'INSERT INTO user_logs (user_id, action_type, detail) VALUES (?, ?, ?)';
      db.query(logSql, [userId, 'learn', `学会了单词 ${word}`], (logErr) => {
          if(logErr) console.error("Log error:", logErr);
      });

      res.send({ status: 'ok' });
    });
  });
});

// 4. Get Progress
app.get('/api/progress', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.send([]); // Return empty if no user

  const sql = 'SELECT word FROM user_progress WHERE user_id = ?';
  db.query(sql, [userId], (err, results) => {
    if (err) res.status(500).send('Error');
    else res.send(results.map(r => r.word));
  });
});

// 5. Get User Activities
app.get('/api/user/activities', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.send([]);

  const sql = 'SELECT action_type, detail, created_at FROM user_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 10';
  db.query(sql, [userId], (err, results) => {
    if (err) res.status(500).send('Error');
    else res.send(results);
  });
});

// 6. Get Radar Data
app.get('/api/user/radar', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.send({ form: 50, usage: 50, meaning: 50 });

  const sql = `
    SELECT 
      (SELECT COUNT(*) FROM user_progress WHERE user_id = ?) as word_count,
      (SELECT COUNT(*) FROM chat_history WHERE user_id = ?) as chat_count
  `;

  db.query(sql, [userId, userId], (err, results) => {
    if (err) return res.status(500).send('Error');
    
    const data = results[0] || { word_count: 0, chat_count: 0 };
    
    const meaningScore = Math.min(data.word_count * 5 + 20, 100);
    const usageScore = Math.min(data.chat_count * 2 + 20, 100);
    const formScore = Math.min(60 + data.word_count * 2, 100);

    res.send({ 
      meaning: meaningScore, 
      usage: usageScore, 
      form: formScore 
    });
  });
});

// ================= Auth APIs =================

// 7. Register
app.post('/api/register', (req, res) => {
  const { username, password, nickname } = req.body;
  const finalNickname = nickname || '新同学';
  
  const sql = 'INSERT INTO users (username, password, nickname, role) VALUES (?, ?, ?, "student")';
  db.query(sql, [username, password, finalNickname], (err, result) => {
    if (err) {
      console.error("Register Error:", err);
      res.send({ status: 'error', message: '用户名已存在' });
    } else {
      const newUserId = result.insertId;
      const logSql = 'INSERT INTO user_logs (user_id, action_type, detail) VALUES (?, ?, ?)';
      db.query(logSql, [newUserId, 'join', '加入了英语学习大家庭 🎉']);
      res.send({ status: 'ok' });
    }
  });
});

// 8. Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';
  db.query(sql, [username, password], (err, results) => {
    if (results.length > 0) {
      const user = results[0];
      const logSql = 'INSERT INTO user_logs (user_id, action_type, detail) VALUES (?, ?, ?)';
      db.query(logSql, [user.id, 'login', '登录了系统']);

      res.send({ 
        status: 'ok', 
        user: { 
          id: user.id, 
          username: user.username, 
          nickname: user.nickname, 
          avatar: user.avatar,
          role: user.role 
        } 
      });
    } else {
      res.send({ status: 'fail', message: '账号或密码错误' });
    }
  });
});

// 9. Update User
app.post('/api/user/update', (req, res) => {
  const { id, nickname, avatar } = req.body;
  const sql = 'UPDATE users SET nickname = ?, avatar = ? WHERE id = ?';
  db.query(sql, [nickname, avatar, id], (err) => {
    if (err) res.status(500).send('Error');
    else res.send({ status: 'ok', user: { id, nickname, avatar } });
  });
});

// ================= Admin APIs =================

// server.js 中的管理员接口修改版

// 10. 管理员获取全校真实数据 (带权限验证)
app.get('/api/admin/all_students', (req, res) => {
  const { adminId } = req.query; // 获取请求者的 ID

  if (!adminId) return res.status(403).send('无权访问');

  // 🔒 第三把锁：先查这个 ID 是不是 admin
  const checkSql = 'SELECT role FROM users WHERE id = ?';
  db.query(checkSql, [adminId], (err, results) => {
    if (err) return res.status(500).send('Database Error');
    
    // 如果没找到人，或者这人不是 admin
    if (results.length === 0 || results[0].role !== 'admin') {
      console.log(`⚠️ 警告：用户 ID ${adminId} 试图非法访问后台`);
      return res.status(403).send('权限不足');
    }

    // ✅ 验证通过，才执行查询全校数据的 SQL
    const sql = `
      SELECT 
        u.id, u.nickname, u.username, u.avatar, u.role,
        (SELECT COUNT(*) FROM user_progress WHERE user_id = u.id) AS learned_count,
        (SELECT COUNT(*) FROM chat_history WHERE user_id = u.id) AS chat_count
      FROM users u
    `;

    db.query(sql, (err, users) => {
      if (err) return res.status(500).send('Error');
      res.send(users);
    });
  });
});

// Start Server
app.listen(3000, () => {
  console.log('🚀 Real Backend Running at http://localhost:3000');
});