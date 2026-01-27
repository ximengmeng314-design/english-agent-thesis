<template>
  <div class="login-container">
    <div class="split-layout">
      
      <div class="visual-side">
        <div class="visual-content">
          <div class="brand-logo">🦄 AI English</div>
          <h1 class="slogan">开启你的<br>英语学习之旅</h1>
          <p class="sub-slogan">个性化知识图谱 · AI 智能语伴</p>
          
          <div class="illustration-box">
            <span class="floating-icon book">📚</span>
            <span class="floating-icon bulb">💡</span>
            <span class="floating-icon globe">🌍</span>
            <div class="character">🧑‍🎓</div>
          </div>

          <div class="testimonial">
            <div class="avatar-group">
              <span class="u-avatar">👦</span>
              <span class="u-avatar">👧</span>
              <span class="u-avatar">👩</span>
            </div>
            <p>已有 10,000+ 学习者加入</p>
          </div>
        </div>
        <div class="bg-circle c1"></div>
        <div class="bg-circle c2"></div>
      </div>

      <div class="form-side">
        
        <div v-if="isLoginMode" class="form-wrapper fade-in">
          <div class="form-header">
            <h2>欢迎回来 👋</h2>
            <p>继续你的单词探索冒险吧！</p>
          </div>

          <div class="input-group">
            <label>账号</label>
            <div class="input-box">
              <span class="prefix-icon">📧</span>
              <input v-model="form.username" type="text" placeholder="请输入用户名" />
            </div>
          </div>

          <div class="input-group">
            <label>密码</label>
            <div class="input-box">
              <span class="prefix-icon">🔒</span>
              <input :type="showPassword ? 'text' : 'password'" v-model="form.password" placeholder="请输入密码" />
              <span class="suffix-icon" @click="showPassword = !showPassword">
                {{ showPassword ? '👀' : '👁️' }}
              </span>
            </div>
          </div>

          <div class="form-options">
            <label class="checkbox"><input type="checkbox"> 记住我</label>
            <span class="forgot-link">忘记密码?</span>
          </div>

          <button class="submit-btn" @click="handleLogin" :disabled="isLoading">
            <span v-if="!isLoading">登 录</span>
            <span v-else class="spinner">↻</span>
          </button>

          <div class="divider"><span>或者</span></div>

          <div class="social-login">
            <button class="social-btn google">G</button>
            <button class="social-btn wechat">💬</button>
          </div>

          <p class="switch-mode">
            还没有账号？ <span @click="toggleMode">立即注册</span>
          </p>
        </div>

        <div v-else class="form-wrapper fade-in">
          <div class="form-header">
            <h2>创建账号 ✨</h2>
            <p>加入我们，开始高效学习</p>
          </div>

          <div class="input-group">
            <label>用户名</label>
            <div class="input-box">
              <span class="prefix-icon">👤</span>
              <input v-model="form.username" type="text" placeholder="设置一个好听的名字" />
            </div>
          </div>

          <div class="input-group">
            <label>密码</label>
            <div class="input-box">
              <span class="prefix-icon">🔒</span>
              <input type="password" v-model="form.password" placeholder="6位以上字符" />
            </div>
            <div class="strength-bar" v-if="form.password">
              <div class="bar-fill" :class="passwordStrength"></div>
            </div>
          </div>

          <div class="input-group">
            <label>确认密码</label>
            <div class="input-box">
              <span class="prefix-icon">🔐</span>
              <input type="password" v-model="form.confirmPassword" placeholder="再次输入密码" />
            </div>
          </div>

          <div class="agreement">
            <input type="checkbox" id="agree" />
            <label for="agree">我已阅读并同意 <a href="#">用户协议</a></label>
          </div>

          <button class="submit-btn register" @click="handleRegister" :disabled="isLoading">
            <span v-if="!isLoading">注 册</span>
            <span v-else class="spinner">↻</span>
          </button>

          <p class="switch-mode">
            已有账号？ <span @click="toggleMode">直接登录</span>
          </p>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { ElMessage } from 'element-plus';

const emit = defineEmits(['login']); // 父组件监听 @login
const isLoginMode = ref(true);
const showPassword = ref(false);
const isLoading = ref(false);

const form = reactive({ 
  username: '', 
  password: '', 
  confirmPassword: '', 
  nickname: '' // 注册时可选
});

const BACKEND_URL = 'http://localhost:3000/api';

// 计算密码强度样式
const passwordStrength = computed(() => {
  const len = form.password.length;
  if (len === 0) return '';
  if (len < 6) return 'weak';
  if (len < 10) return 'medium';
  return 'strong';
});

function toggleMode() {
  isLoginMode.value = !isLoginMode.value;
  // 清空表单
  form.username = '';
  form.password = '';
  form.confirmPassword = '';
}

async function handleLogin() {
  if (!form.username || !form.password) return ElMessage.warning('请输入账号和密码');
  
  isLoading.value = true;
  try {
    const res = await fetch(`${BACKEND_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: form.username, password: form.password })
    });
    const data = await res.json();
    
    if (data.status === 'ok') {
      ElMessage.success(`欢迎回来，${data.user.nickname}!`);
      // 触发父组件事件，传递用户信息
      emit('login', data.user); 
    } else {
      ElMessage.error(data.message || '登录失败');
    }
  } catch (e) {
    ElMessage.error('服务器连接失败');
  } finally {
    isLoading.value = false;
  }
}

async function handleRegister() {
  if (!form.username || !form.password) return ElMessage.warning('请填写完整');
  if (form.password !== form.confirmPassword) return ElMessage.warning('两次密码不一致');

  isLoading.value = true;
  try {
    const res = await fetch(`${BACKEND_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        username: form.username, 
        password: form.password,
        nickname: form.username // 默认昵称=用户名
      })
    });
    const data = await res.json();

    if (data.status === 'ok') {
      ElMessage.success('注册成功！正在为您登录...');
      // 注册成功后直接登录
      handleLogin();
    } else {
      ElMessage.error(data.message || '注册失败');
    }
  } catch (e) {
    ElMessage.error('服务器连接失败');
  } finally {
    isLoading.value = false;
  }
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  width: 100vw;
  background: #f0f2f5;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Inter', sans-serif;
}

.split-layout {
  display: flex;
  width: 1000px;
  height: 600px;
  background: white;
  border-radius: 24px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.1);
  overflow: hidden;
}

/* === 左侧视觉区 === */
.visual-side {
  width: 45%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  padding: 40px;
  color: white;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}

.brand-logo { font-weight: bold; letter-spacing: 1px; font-size: 18px; }
.slogan { font-size: 36px; line-height: 1.2; margin-bottom: 10px; font-weight: 800; }
.sub-slogan { opacity: 0.8; font-size: 14px; }

/* 3D 插画模拟 */
.illustration-box {
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.character { font-size: 80px; filter: drop-shadow(0 10px 20px rgba(0,0,0,0.2)); animation: float 3s infinite ease-in-out; }
.floating-icon { position: absolute; font-size: 30px; animation: float 4s infinite ease-in-out; }
.book { top: 20%; left: 10%; animation-delay: 0.5s; }
.bulb { top: 30%; right: 10%; animation-delay: 1s; }
.globe { bottom: 20%; left: 20%; animation-delay: 1.5s; }

@keyframes float { 0%,100% {transform:translateY(0);} 50% {transform:translateY(-15px);} }

.testimonial { display: flex; align-items: center; gap: 10px; font-size: 12px; opacity: 0.9; }
.avatar-group { display: flex; }
.u-avatar { width: 24px; height: 24px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: -8px; border: 2px solid #764ba2; font-size: 14px; }

/* 背景装饰球 */
.bg-circle { position: absolute; border-radius: 50%; background: rgba(255,255,255,0.1); }
.c1 { width: 200px; height: 200px; top: -50px; left: -50px; }
.c2 { width: 300px; height: 300px; bottom: -80px; right: -80px; }

/* === 右侧表单区 === */
.form-side {
  width: 55%;
  padding: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.form-wrapper { width: 100%; max-width: 320px; }
.form-header h2 { margin: 0 0 8px 0; color: #2d3436; font-size: 28px; }
.form-header p { color: #b2bec3; font-size: 14px; margin-bottom: 30px; }

.input-group { margin-bottom: 20px; }
.input-group label { display: block; font-size: 12px; color: #636e72; margin-bottom: 6px; font-weight: 600; }
.input-box {
  display: flex;
  align-items: center;
  border: 1px solid #dfe6e9;
  border-radius: 12px;
  padding: 0 12px;
  background: #fdfdfd;
  transition: 0.3s;
}
.input-box:focus-within { border-color: #6c5ce7; box-shadow: 0 0 0 3px rgba(108, 92, 231, 0.1); background: white; }
.prefix-icon { font-size: 16px; margin-right: 10px; opacity: 0.7; }
.suffix-icon { cursor: pointer; opacity: 0.5; font-size: 14px; }
.suffix-icon:hover { opacity: 1; }
input { border: none; width: 100%; padding: 12px 0; outline: none; background: transparent; font-size: 14px; color: #2d3436; }

/* 密码强度 */
.strength-bar { height: 3px; background: #eee; margin-top: 5px; border-radius: 2px; overflow: hidden; }
.bar-fill { height: 100%; width: 0; transition: width 0.3s, background 0.3s; }
.weak { width: 33%; background: #ff7675; }
.medium { width: 66%; background: #fdcb6e; }
.strong { width: 100%; background: #00b894; }

.form-options { display: flex; justify-content: space-between; font-size: 12px; color: #636e72; margin-bottom: 25px; }
.forgot-link { color: #6c5ce7; cursor: pointer; }

.submit-btn {
  width: 100%;
  padding: 14px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(90deg, #6c5ce7, #a29bfe);
  color: white;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: 0.2s;
  box-shadow: 0 4px 15px rgba(108, 92, 231, 0.3);
}
.submit-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(108, 92, 231, 0.4); }
.submit-btn:disabled { opacity: 0.7; cursor: not-allowed; }
.submit-btn.register { background: linear-gradient(90deg, #00cec9, #00b894); box-shadow: 0 4px 15px rgba(0, 184, 148, 0.3); }

.divider { text-align: center; margin: 25px 0; position: relative; }
.divider::before { content: ''; position: absolute; left: 0; top: 50%; width: 100%; height: 1px; background: #eee; }
.divider span { background: white; padding: 0 10px; color: #b2bec3; font-size: 12px; position: relative; }

.social-login { display: flex; justify-content: center; gap: 15px; margin-bottom: 20px; }
.social-btn { width: 40px; height: 40px; border-radius: 50%; border: 1px solid #eee; background: white; cursor: pointer; transition: 0.2s; }
.social-btn:hover { background: #f5f6fa; transform: scale(1.1); }

.switch-mode { text-align: center; font-size: 13px; color: #636e72; }
.switch-mode span { color: #6c5ce7; font-weight: bold; cursor: pointer; margin-left: 5px; }
.switch-mode span:hover { text-decoration: underline; }

.agreement { font-size: 12px; color: #636e72; margin-bottom: 20px; display: flex; align-items: center; gap: 5px; }
.agreement a { color: #6c5ce7; text-decoration: none; }

.fade-in { animation: fadeIn 0.4s ease; }
@keyframes fadeIn { from { opacity: 0; transform: translateX(10px); } to { opacity: 1; transform: translateX(0); } }
.spinner { display: inline-block; animation: spin 1s linear infinite; }
@keyframes spin { 100% { transform: rotate(360deg); } }

/* 响应式适配 */
@media (max-width: 768px) {
  .split-layout { flex-direction: column; width: 90%; height: auto; }
  .visual-side { width: 100%; padding: 30px; height: 200px; }
  .form-side { width: 100%; padding: 30px; }
  .illustration-box { display: none; } /* 移动端隐藏大插画 */
}
</style>