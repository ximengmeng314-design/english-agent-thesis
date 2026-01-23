<template>
  <div class="login-container">
    <div class="login-card">
      <div class="header">
        <h1>🎓 AI English Agent</h1>
        <p>{{ isLoginMode ? '欢迎回来，继续学习吧！' : '注册账号，开启英语之旅' }}</p>
      </div>

      <div class="form-group">
        <input v-model="form.username" type="text" placeholder="请输入用户名" />
        <input v-model="form.password" type="password" placeholder="请输入密码" />
      </div>

      <button class="main-btn" @click="handleSubmit">
        {{ isLoginMode ? '登录' : '立即注册' }}
      </button>

      <div class="toggle-link" @click="isLoginMode = !isLoginMode">
        {{ isLoginMode ? '没有账号？去注册' : '已有账号？去登录' }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const isLoginMode = ref(true);
const form = reactive({ username: '', password: '' });

const handleSubmit = async () => {
  if (!form.username || !form.password) return alert('请填全信息哦');

  const endpoint = isLoginMode.value ? '/api/login' : '/api/register';
  
  try {
    const res = await fetch('http://localhost:3000' + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const data = await res.json();

    if (data.status === 'ok') {
      if (isLoginMode.value) {
        // 登录成功：把用户信息存到浏览器本地 (localStorage)
        localStorage.setItem('currentUser', JSON.stringify(data.user));
        alert(`欢迎回来，${data.user.nickname}!`);
        router.push('/'); // 跳转到首页
      } else {
        alert('注册成功，请登录！');
        isLoginMode.value = true; // 切换回登录态
      }
    } else {
      alert(data.message || '操作失败');
    }
  } catch (e) {
    alert('连接后端失败');
  }
};
</script>

<style scoped>
.login-container { 
  height: 100vh; display: flex; align-items: center; justify-content: center; 
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
}
.login-card { 
  background: white; padding: 40px; border-radius: 20px; width: 320px; 
  box-shadow: 0 10px 25px rgba(0,0,0,0.2); text-align: center; 
}
.header h1 { margin: 0 0 10px; color: #333; font-size: 22px; }
.header p { color: #888; margin-bottom: 30px; font-size: 14px; }
.form-group input { 
  width: 100%; padding: 12px; margin-bottom: 15px; border: 1px solid #ddd; 
  border-radius: 8px; box-sizing: border-box; outline: none; transition: 0.3s;
}
.form-group input:focus { border-color: #764ba2; }
.main-btn { 
  width: 100%; padding: 12px; background: #764ba2; color: white; border: none; 
  border-radius: 8px; font-weight: bold; cursor: pointer; margin-bottom: 15px; 
}
.main-btn:hover { background: #5b3a7d; }
.toggle-link { color: #667eea; font-size: 12px; cursor: pointer; text-decoration: underline; }
</style>