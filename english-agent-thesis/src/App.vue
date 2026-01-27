<template>
  <div class="app-container">
    
    <LoginView 
      v-if="currentView === 'login'" 
      @login="handleLogin" 
    />
    
    <HomeView 
      v-else-if="currentView === 'home'" 
      @logout="handleLogout" 
      @navigate="navigateTo"
    />

    <AdminView 
      v-else-if="currentView === 'admin'" 
      @navigate="navigateTo"
    />

    <ProfileView 
      v-else-if="currentView === 'profile'" 
      @navigate="navigateTo"
    />
    
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';

// 引入组件
import LoginView from './views/LoginView.vue';
import HomeView from './views/HomeView.vue';
import AdminView from './views/AdminView.vue';
import ProfileView from './views/ProfileView.vue';

// 状态管理
const currentView = ref('login'); // 默认显示登录页

// 初始化：检查是否有登录缓存
onMounted(() => {
  const user = localStorage.getItem('user');
  if (user) {
    currentView.value = 'home'; // 如果有缓存，直接进主页
  }
});

// --- 事件处理 ---

// 🔥 修正：处理登录成功
function handleLogin(userData) {
  console.log("App收到登录信号:", userData);
  // 确保数据存入本地 (双重保险)
  localStorage.setItem('user', JSON.stringify(userData));
  // 切换视图
  currentView.value = 'home';
}

// 处理退出
function handleLogout() {
  localStorage.removeItem('user');
  currentView.value = 'login';
}

// 统一跳转函数
function navigateTo(pageName) {
  console.log("跳转到:", pageName);
  currentView.value = pageName;
}
</script>

<style>
/* 全局样式 */
body { 
  margin: 0; 
  padding: 0; 
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; 
  background-color: #f0f2f5;
}
</style>