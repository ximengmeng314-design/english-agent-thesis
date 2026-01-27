<template>
  <div class="dashboard-container">
    
    <div class="header-card fade-in-down">
      <div class="user-main">
        <div class="avatar-wrapper" @click="isEditing = true">
          <div class="avatar">{{ currentUser.avatar || '🧑‍🎓' }}</div>
          <div class="edit-badge">✏️ 编辑</div>
        </div>
        <div class="user-text">
          <h1 class="nickname">{{ currentUser.nickname || '新同学' }}</h1>
          <div class="user-meta">
            <span class="tag">🚀 探索者 Lv.{{ userLevel }}</span>
            <span class="tag">📅 已加入学习</span> 
          </div>
          <div class="level-bar-container">
            <div class="level-info">
              <span>EXP {{ currentExp }}/{{ maxExp }}</span>
              <span>距离升级还需 {{ maxExp - currentExp }}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" :style="{ width: (currentExp / maxExp * 100) + '%' }"></div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="header-stats">
        <div class="stat-item">
          <div class="stat-val">🔥 {{ streakDays }}</div>
          <div class="stat-label">连续打卡</div>
        </div>
        <div class="stat-item">
          <div class="stat-val">🎯 {{ learnedCount }}</div>
          <div class="stat-label">已学单词</div>
        </div>
      </div>
    </div>

    <div class="grid-layout fade-in-up">
      
      <div class="col-left">
        <div class="card radar-card">
          <div class="card-title">🧠 真实能力画像 (Real Data)</div>
          <div class="radar-container">
            <svg viewBox="0 0 200 180" class="radar-svg">
              <polygon points="100,20 178,150 22,150" class="radar-bg" />
              <polygon points="100,50 152,130 48,130" class="radar-bg-inner" />
              <line x1="100" y1="90" x2="100" y2="20" class="radar-axis"/>
              <line x1="100" y1="90" x2="178" y2="150" class="radar-axis"/>
              <line x1="100" y1="90" x2="22" y2="150" class="radar-axis"/>

              <polygon :points="radarPoints" class="radar-data" />
              
              <circle cx="100" cy="20" r="3" fill="#a29bfe"/>
              <circle cx="178" cy="150" r="3" fill="#a29bfe"/>
              <circle cx="22" cy="150" r="3" fill="#a29bfe"/>

              <text x="100" y="15" text-anchor="middle" class="radar-label">📝 形式 ({{ abilityScores.form || 0 }})</text>
              <text x="185" y="160" text-anchor="middle" class="radar-label">🗣️ 用法 ({{ abilityScores.usage || 0 }})</text>
              <text x="15" y="160" text-anchor="middle" class="radar-label">💡 意义 ({{ abilityScores.meaning || 0 }})</text>
            </svg>
          </div>
          <p class="persona-desc">
            数据来源：Meaning(已学单词量), Usage(互动对话量), Form(基础分+学习量)。
            <br>多学多聊，雷达图会变大哦！
          </p>
        </div>
      </div>

      <div class="col-right">
        <div class="card activity-card">
          <div class="card-title">📅 真实活动记录 (Timeline)</div>
          <div class="timeline" v-if="activities.length > 0">
            <div class="t-item" v-for="(act, idx) in activities" :key="idx">
              <div class="t-dot" :class="{ active: idx === 0 }"></div>
              <div class="t-content">
                <div class="t-time">{{ new Date(act.created_at).toLocaleString() }}</div>
                <div class="t-text">
                  <span v-if="act.action_type === 'login'">🔑 登录成功</span>
                  <span v-else-if="act.action_type === 'learn'">📚 {{ act.detail }}</span>
                  <span v-else-if="act.action_type === 'join'">🎉 {{ act.detail }}</span>
                  <span v-else>{{ act.detail }}</span>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="empty-log">暂无活动记录，快去学习吧！</div>
        </div>
      </div>

    </div>

    <div v-if="isEditing" class="modal-overlay" @click.self="isEditing = false">
      <div class="profile-card modal-content">
        <h2>🛠️ 编辑资料</h2>
        <div class="form-item">
          <label>选择头像</label>
          <div class="avatar-selector">
            <div 
              v-for="emoji in emojis" :key="emoji"
              :class="['emoji-item', form.avatar === emoji ? 'selected' : '']"
              @click="form.avatar = emoji"
            >
              {{ emoji }}
            </div>
          </div>
        </div>
        <div class="form-item">
          <label>昵称</label>
          <input v-model="form.nickname" type="text" placeholder="你的名字" />
        </div>
        <div class="btn-group">
          <button class="save-btn" @click="saveProfile">保存</button>
          <button class="cancel-btn" @click="isEditing = false">取消</button>
        </div>
      </div>
    </div>

    <div class="floating-back" @click="$emit('navigate', 'home')">
      ↩ 返回首页
    </div>

  </div>
</template>

<script setup>
import { reactive, ref, onMounted, computed } from 'vue';
import { ElMessage } from 'element-plus';

const BACKEND_URL = 'http://localhost:3000/api';

// --- 状态数据 ---
const isEditing = ref(false);
const currentUser = ref({});
const emojis = ['👦', '👧', '🧑‍🎓', '🦄', '🤖', '🐱', '🐶', '🦁'];
const form = reactive({ id: null, nickname: '', avatar: '' });

const userLevel = ref(1);
const currentExp = ref(0);
const maxExp = ref(100);
const streakDays = ref(1);
const learnedCount = ref(0);

const activities = ref([]);
const abilityScores = reactive({ form: 50, usage: 50, meaning: 50 });

// --- 雷达图坐标计算 ---
const radarPoints = computed(() => {
  // 🔥 修复：防止数据未加载时出现 NaN 报错，给个默认值 50
  const f = abilityScores.form || 50;
  const u = abilityScores.usage || 50;
  const m = abilityScores.meaning || 50;

  const y1 = 90 - (f / 100 * 70); 
  const x2 = 100 + (u / 100 * 78);
  const y2 = 90 + (u / 100 * 60);
  const x3 = 100 - (m / 100 * 78);
  const y3 = 90 + (m / 100 * 60);

  return `100,${y1} ${x2},${y2} ${x3},${y3}`;
});

// --- 生命周期 & 方法 ---
onMounted(async () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  if (user && user.id) {
    currentUser.value = user;
    form.id = user.id;
    form.nickname = user.nickname;
    form.avatar = user.avatar;
    const uid = user.id;

    // 1. 获取基础进度
    try {
      const res = await fetch(`${BACKEND_URL}/progress?userId=${uid}`);
      const d = await res.json();
      learnedCount.value = d.length;
      
      const total = d.length * 10; 
      currentExp.value = total % 100;
      maxExp.value = 100 + Math.floor(total / 100) * 50;
      userLevel.value = Math.floor(total / 100) + 1;
    } catch(e) {}

    // 2. 获取真实雷达数据
    try {
      const res = await fetch(`${BACKEND_URL}/user/radar?userId=${uid}`);
      const d = await res.json();
      if(d) {
          abilityScores.form = d.form;
          abilityScores.usage = d.usage;
          abilityScores.meaning = d.meaning;
      }
    } catch(e) {}

    // 3. 获取真实活动日志
    try {
      const res = await fetch(`${BACKEND_URL}/user/activities?userId=${uid}`);
      const d = await res.json();
      activities.value = d;
    } catch(e) {}
  }
});

async function saveProfile() {
  try {
    const res = await fetch(`${BACKEND_URL}/user/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const data = await res.json();
    if (data.status === 'ok') {
      const newUser = { ...currentUser.value, ...data.user };
      localStorage.setItem('user', JSON.stringify(newUser));
      currentUser.value = newUser;
      isEditing.value = false;
      ElMessage.success('个人资料已更新 ✨');
    }
  } catch (e) {
    ElMessage.error('保存失败');
  }
}
</script>

<style scoped>
/* ================= 布局优化部分 ================= */
.dashboard-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding: 40px;
  font-family: 'PingFang SC', sans-serif;
  color: #333;
  box-sizing: border-box;
}

.header-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  padding: 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 10px 25px rgba(0,0,0,0.1);
  margin-bottom: 30px;
}

/* 🔥🔥 关键修改：让下方区域自动填满剩余屏幕高度 🔥🔥 */
.grid-layout {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: 30px;
  /* 计算高度：总高 - 头部高 - 间距，保证底部对齐 */
  height: calc(100vh - 280px);
  min-height: 500px; 
}

/* 让每一列都撑满高度 */
.col-left, .col-right { 
  display: flex; 
  flex-direction: column; 
  height: 100%;
  overflow: hidden;
}

/* 让卡片撑满列高 */
.card {
  background: white;
  border-radius: 20px;
  padding: 25px;
  box-shadow: 0 8px 20px rgba(0,0,0,0.05);
  transition: transform 0.2s;
  /* 关键：让卡片高度拉伸到 100% */
  height: 100%;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

/* 左侧雷达图居中 */
.radar-card {
  justify-content: center;
  align-items: center;
  position: relative;
}
.radar-card .card-title {
  position: absolute;
  top: 25px;
  left: 25px;
  width: calc(100% - 50px);
}

/* 右侧时间线：内部滚动 */
.timeline {
  flex: 1; /* 占据卡片剩余空间 */
  overflow-y: auto; /* 🔥 内容多了就滚动，不撑开盒子 */
  padding-left: 10px; 
  border-left: 2px solid #f0f0f0; 
  margin-left: 10px;
  padding-right: 5px;
}

/* 美化滚动条 */
.timeline::-webkit-scrollbar { width: 6px; }
.timeline::-webkit-scrollbar-thumb { background: #dfe6e9; border-radius: 3px; }
.timeline::-webkit-scrollbar-track { background: transparent; }

/* ⬇️ 原有样式保持不变 ⬇️ */
.user-main { display: flex; align-items: center; gap: 20px; flex: 1; }
.avatar-wrapper { position: relative; cursor: pointer; transition: transform 0.2s; }
.avatar-wrapper:hover { transform: scale(1.05); }
.avatar { width: 80px; height: 80px; font-size: 40px; background: #e0e7ff; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 10px rgba(118, 75, 162, 0.3); }
.edit-badge { position: absolute; bottom: 0; right: 0; background: #333; color: white; font-size: 10px; padding: 2px 6px; border-radius: 10px; }
.user-text h1 { margin: 0 0 8px 0; font-size: 24px; color: #2d3436; }
.user-meta { display: flex; gap: 10px; margin-bottom: 10px; }
.tag { background: #e0e7ff; color: #4338ca; font-size: 12px; padding: 2px 8px; border-radius: 4px; font-weight: bold; }
.level-bar-container { width: 300px; }
.level-info { display: flex; justify-content: space-between; font-size: 12px; color: #666; margin-bottom: 4px; }
.progress-track { height: 8px; background: #eee; border-radius: 4px; overflow: hidden; }
.progress-fill { height: 100%; background: linear-gradient(90deg, #a29bfe, #6c5ce7); border-radius: 4px; transition: width 0.5s ease; }
.header-stats { display: flex; gap: 40px; padding-right: 20px; }
.stat-item { text-align: center; }
.stat-val { font-size: 24px; font-weight: 800; color: #2d3436; margin-bottom: 4px; }
.stat-label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 1px; }

.card:hover { transform: translateY(-5px); }
.card-title { font-size: 16px; font-weight: bold; color: #4338ca; margin-bottom: 20px; padding-bottom: 10px; border-bottom: 1px solid #f0f0f0; }

.radar-container { display: flex; justify-content: center; margin-bottom: 15px; }
.radar-svg { width: 220px; height: 180px; overflow: visible; }
.radar-bg { fill: rgba(162, 155, 254, 0.1); stroke: #dcdde1; stroke-width: 1; }
.radar-bg-inner { fill: none; stroke: #dcdde1; stroke-dasharray: 4; }
.radar-axis { stroke: #dcdde1; stroke-width: 1; }
.radar-data { fill: rgba(108, 92, 231, 0.5); stroke: #6c5ce7; stroke-width: 2; transition: all 1s ease; }
.radar-label { font-size: 10px; fill: #636e72; font-weight: bold; }
.persona-desc { font-size: 13px; color: #666; line-height: 1.6; background: #fafafa; padding: 10px; border-radius: 8px; margin-top: auto; width: 100%; box-sizing: border-box; }

.t-item { position: relative; padding-left: 20px; margin-bottom: 25px; }
.t-dot { width: 10px; height: 10px; background: #ccc; border-radius: 50%; position: absolute; left: -6px; top: 5px; border: 2px solid white; }
.t-dot.active { background: #6c5ce7; box-shadow: 0 0 0 3px rgba(108, 92, 231, 0.2); }
.t-time { font-size: 12px; color: #999; margin-bottom: 4px; }
.t-text { font-size: 13px; color: #333; line-height: 1.4; }
.empty-log { color: #999; text-align: center; font-size: 13px; margin-top: 20px; }

.modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; backdrop-filter: blur(5px); }
.modal-content { width: 400px; padding: 0; overflow: hidden; }
.profile-card { background: white; padding: 30px; border-radius: 20px; }
.avatar-selector { display: flex; gap: 10px; margin: 10px 0; }
.emoji-item { font-size: 24px; padding: 10px; background: #f9f9f9; border-radius: 8px; cursor: pointer; border: 2px solid transparent; }
.emoji-item.selected { border-color: #6c5ce7; background: #e0e7ff; }
.form-item input { width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 8px; margin-top: 5px; }
.btn-group { display: flex; gap: 10px; margin-top: 20px; }
.btn-group button { flex: 1; padding: 10px; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; }
.save-btn { background: #6c5ce7; color: white; }
.cancel-btn { background: #f1f2f6; color: #666; }

.floating-back { position: fixed; bottom: 30px; left: 30px; background: white; padding: 10px 20px; border-radius: 30px; box-shadow: 0 5px 15px rgba(0,0,0,0.1); cursor: pointer; font-weight: bold; color: #6c5ce7; transition: 0.2s; z-index: 999; }
.floating-back:hover { transform: translateY(-3px); box-shadow: 0 8px 20px rgba(0,0,0,0.2); }

.fade-in-down { animation: fadeInDown 0.6s ease; }
.fade-in-up { animation: fadeInUp 0.6s ease; }
@keyframes fadeInDown { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
</style>