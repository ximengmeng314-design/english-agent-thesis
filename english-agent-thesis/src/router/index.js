import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import AdminView from '../views/AdminView.vue'
import LoginView from '../views/LoginView.vue'
import ProfileView from '../views/ProfileView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/profile', name: 'profile', component: ProfileView },
    { 
      path: '/admin', 
      name: 'admin', 
      component: AdminView,
      meta: { requiresAdmin: true } // 🏷️ 给后台贴个标签：闲人免进
    }
  ]
})

// 👮‍♂️ 路由守卫：每次跳转前都要检查
router.beforeEach((to, from, next) => {
  const userJson = localStorage.getItem('currentUser');
  const user = userJson ? JSON.parse(userJson) : null;

  // 1. 如果去任何页面（除了登录页），但没登录 -> 踢回登录页
  if (to.name !== 'login' && !user) {
    return next({ name: 'login' });
  }

  // 2. 如果要去后台 (admin)，但角色不是 admin -> 踢回首页
  if (to.meta.requiresAdmin && user.role !== 'admin') {
    alert('🚫 只有老师才能进入后台哦！');
    return next({ name: 'home' });
  }

  // 3. 通行
  next();
})

export default router