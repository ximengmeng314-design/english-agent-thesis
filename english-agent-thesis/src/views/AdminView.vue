<template>
  <div class="admin-container">
    <div class="sidebar">
      <div class="logo">👨‍🏫</div>
      <h3>教师管理后台</h3>
      <button class="nav-btn active">学生数据看板</button>
      <button class="back-btn" @click="$emit('navigate', 'home')">⬅️ 返回学习大厅</button>
    </div>

    <div class="main-content">
      <header>
        <h2>全校学生学习进度监控</h2>
        <span class="date">{{ new Date().toLocaleDateString() }}</span>
      </header>

      <div class="stats-cards">
        <div class="card blue">
          <h3>总学生数</h3>
          <p>{{ students.length }}</p>
        </div>
        <div class="card green">
          <h3>今日活跃</h3>
          <p>{{ Math.floor(students.length * 0.8) }}</p>
        </div>
        <div class="card purple">
          <h3>平均掌握词汇</h3>
          <p>18.5</p>
        </div>
      </div>

      <div class="table-card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>昵称</th>
              <th>账号</th>
              <th>身份</th>
              <th>已学单词</th>
              <th>互动次数</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in students" :key="s.id">
              <td>#{{ s.id }}</td>
              <td>
                <span class="avatar">{{ s.avatar || '👦' }}</span>
                {{ s.nickname }}
              </td>
              <td>{{ s.username }}</td>
              <td>
                <span :class="['role-tag', s.role === 'admin' ? 'admin' : 'student']">
                  {{ s.role === 'admin' ? '老师' : '学生' }}
                </span>
              </td>
              <td>
                <div class="progress-bar">
                  <div class="fill" :style="{width: (s.learned_count/24*100) + '%'}"></div>
                  <span>{{ s.learned_count || 0 }}/24</span>
                </div>
              </td>
              <td>{{ s.chat_count || 0 }} 次</td>
              <td><span class="status-dot"></span> 在线</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus';

const emit = defineEmits(['navigate']); // 定义跳转事件
const students = ref([]);
const BACKEND_URL = 'http://localhost:3000/api';

onMounted(async () => {
  // 1. 获取当前用户信息
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // 🔒 第一把锁：前端拦截
  if (user.role !== 'admin') {
    ElMessage.error('⛔️ 权限不足！只有教师账号可以访问后台');
    emit('navigate', 'home'); // 踢回主页
    return; // 停止执行后面的代码
  }

  // 2. 如果是管理员，才去请求数据
  try {
    // 🔒 第三把锁的前端配合：请求时带上 adminId，让后端查验
    const res = await fetch(`${BACKEND_URL}/admin/all_students?adminId=${user.id}`);
    
    if (res.status === 403) {
      throw new Error("后端拒绝访问：非管理员身份");
    }
    
    const data = await res.json();
    students.value = data;
  } catch (e) {
    ElMessage.error(e.message || '获取数据失败');
    emit('navigate', 'home');
  }
});
</script>

<style scoped>
.admin-container { display: flex; height: 100vh; background: #f5f7fa; font-family: 'PingFang SC'; }
.sidebar { width: 220px; background: #2c3e50; color: white; padding: 20px; display: flex; flex-direction: column; gap: 20px; }
.logo { font-size: 40px; text-align: center; }
.nav-btn { background: #34495e; color: white; border: none; padding: 12px; border-radius: 8px; text-align: left; cursor: pointer; }
.nav-btn.active { background: #42b983; }
.back-btn { margin-top: auto; background: transparent; border: 1px solid #7f8c8d; color: #bdc3c7; padding: 10px; cursor: pointer; border-radius: 8px; }

.main-content { flex: 1; padding: 30px; overflow-y: auto; }
header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
.stats-cards { display: flex; gap: 20px; margin-bottom: 30px; }
.card { flex: 1; padding: 20px; border-radius: 12px; color: white; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
.blue { background: #3498db; } .green { background: #2ecc71; } .purple { background: #9b59b6; }
.card h3 { margin: 0 0 10px 0; font-size: 14px; opacity: 0.9; }
.card p { margin: 0; font-size: 32px; font-weight: bold; }

.table-card { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; padding: 15px; color: #7f8c8d; font-size: 13px; border-bottom: 1px solid #eee; }
td { padding: 15px; border-bottom: 1px solid #f9f9f9; color: #2c3e50; }
.avatar { margin-right: 8px; }
.role-tag { padding: 2px 8px; border-radius: 4px; font-size: 12px; }
.role-tag.admin { background: #fff3e0; color: #e67e22; }
.role-tag.student { background: #e8f5e9; color: #27ae60; }
.progress-bar { width: 100px; height: 6px; background: #eee; border-radius: 3px; position: relative; display: inline-block; margin-right: 8px; }
.fill { height: 100%; background: #2ecc71; border-radius: 3px; }
.status-dot { width: 8px; height: 8px; background: #2ecc71; border-radius: 50%; display: inline-block; margin-right: 5px; }
</style>