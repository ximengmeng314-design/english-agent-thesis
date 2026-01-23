<template>
  <div class="app-container">
    <nav class="nav-bar">
      <div class="logo">🎓 AI English Agent</div>
      <div class="links">
        <router-link to="/">学习大厅</router-link>
        <router-link to="/admin">后台数据</router-link>
        <router-link to="/profile">👤 个人中心</router-link>
      </div>
    </nav>

    <div class="page-view">
      <router-view />
    </div>
  </div>
</template>

<script setup>
// 这里必须保留一个 script 标签，哪怕是空的，否则有些编译器会报错
</script>

<style>
/* 全局基础样式 */
body { margin: 0; padding: 0; font-family: 'PingFang SC', sans-serif; background-color: #f4f8fb; }
a { text-decoration: none; }

/* 导航栏样式 */
.nav-bar {
  background: #2c3e50;
  height: 60px;
  padding: 0 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: white;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.logo { font-size: 18px; font-weight: bold; }

.links { display: flex; gap: 20px; }
.links a { 
  color: #bdc3c7; 
  font-size: 14px; 
  transition: 0.3s; 
  padding: 5px 10px;
  border-radius: 4px;
}
.links a:hover { color: white; background: rgba(255,255,255,0.1); }
.links a.router-link-active { color: #42b983; font-weight: bold; }

.page-view {
  min-height: calc(100vh - 60px); /* 减去导航栏高度 */
}
</style>