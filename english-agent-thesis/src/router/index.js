import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AdminView from '../views/AdminView.vue'
import LoginView from '../views/LoginView.vue'   // <--- 新增
import ProfileView from '../views/ProfileView.vue' // <--- 新增

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/admin', name: 'admin', component: AdminView },
    { path: '/login', name: 'login', component: LoginView },   // <--- 新增
    { path: '/profile', name: 'profile', component: ProfileView } // <--- 新增
  ]
})
// 简单的路由守卫：没登录不准看首页 (选配)
router.beforeEach((to, from, next) => {
  const isLogin = localStorage.getItem('currentUser');
  if (to.name !== 'login' && !isLogin) {
    next({ name: 'login' }); // 没登录全踢去登录页
  } else {
    next();
  }
})

export default router