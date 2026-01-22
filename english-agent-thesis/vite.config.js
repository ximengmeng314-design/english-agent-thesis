import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // 强制定义 global 为 window，解决 neo4j-driver 在浏览器报错的问题
  define: {
    global: 'window', 
  },
  // 优化依赖项预构建
  optimizeDeps: {
    include: ['neo4j-driver'] 
  }
})