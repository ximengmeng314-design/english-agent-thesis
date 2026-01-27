<template>
  <div class="card story-card" :class="{ 'is-expanded': isExpanded }">
    
    <div class="story-header">
      <div class="daily-badge">📅 Daily Story</div>
      <div class="illustration">
        <span class="emoji">🦄</span>
      </div>
      <div class="header-overlay"></div>
    </div>

    <div class="story-body">
      <h3 class="title">{{ story.title }}</h3>
      
      <div class="meta-row">
        <span class="meta-tag">🔥 难度: ⭐⭐</span>
        <span class="meta-tag">⏱️ 2min 阅读</span>
      </div>

      <div class="content-text">
        <p class="intro">{{ story.intro }}</p>
        
        <div v-if="isExpanded" class="full-text fade-in">
          <p v-for="(para, index) in story.content" :key="index">
            {{ para }}
          </p>
          <div class="vocab-box">
            <strong>🔑 Key Word:</strong> {{ story.keyword }}
          </div>
        </div>
      </div>

      <button class="expand-btn" @click="toggleExpand">
        <span>{{ isExpanded ? '收起 (Fold)' : '阅读全文 (Read More)' }}</span>
        <span class="arrow" :class="{ rotate: isExpanded }">▼</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const isExpanded = ref(false);

// 模拟每日故事数据 (以后可以从后端 API 获取)
const story = ref({
  title: "The Dream of a Little Star",
  intro: "Once upon a time, there was a tiny star who wanted to shine brighter than the moon...",
  content: [
    "Every night, the little star would try its best to glow, but the moon was just too bright. 'Don't worry,' said the old cloud, 'Your time will come.'",
    "One particularly dark night, the moon went to sleep early. The sky was pitch black. Suddenly, the little star realized this was its chance!",
    "It took a deep breath and glowed with all its might. Travelers on the ground looked up and said, 'Look at that beautiful star guiding our way!'",
    "Moral: Everyone has their own moment to shine."
  ],
  keyword: "Glow (v. 发光)"
});

function toggleExpand() {
  isExpanded.value = !isExpanded.value;
}
</script>

<style scoped>
.story-card {
  padding: 0; /* 卡片内部无内边距，为了让 Header 贴边 */
  border: none;
  overflow: hidden;
  background: white;
  transition: all 0.3s ease;
  border-radius: 16px;
  /* 基础阴影由父组件或全局样式控制，这里微调 */
}

/* 封面设计 */
.story-header {
  height: 140px;
  background: linear-gradient(135deg, #a29bfe, #6c5ce7);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.daily-badge {
  position: absolute;
  top: 15px;
  left: 15px;
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(5px);
  color: white;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: bold;
  letter-spacing: 0.5px;
}

.illustration .emoji {
  font-size: 60px;
  filter: drop-shadow(0 4px 10px rgba(0,0,0,0.2));
  animation: float 3s ease-in-out infinite;
}

/* 漂浮动画 */
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

/* 内容区 */
.story-body {
  padding: 20px;
}

.title {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 700;
  color: #2d3436;
}

.meta-row {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.meta-tag {
  font-size: 11px;
  color: #636e72;
  background: #f1f2f6;
  padding: 2px 8px;
  border-radius: 4px;
}

.content-text {
  font-size: 14px;
  line-height: 1.6;
  color: #4a4a4a;
  margin-bottom: 15px;
}

.intro {
  margin: 0;
  color: #636e72;
}

.full-text p {
  margin-top: 10px;
}

.vocab-box {
  margin-top: 15px;
  padding: 10px;
  background: #fff3cd; /* 浅黄色高亮重点 */
  border-left: 3px solid #ffc107;
  border-radius: 4px;
  font-size: 13px;
  color: #856404;
}

/* 按钮 */
.expand-btn {
  width: 100%;
  background: transparent;
  border: 1px dashed #dfe6e9;
  padding: 10px;
  border-radius: 8px;
  color: #6c5ce7;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.expand-btn:hover {
  background: #f8f9fa;
  border-color: #6c5ce7;
}

.arrow {
  font-size: 10px;
  transition: transform 0.3s;
}
.arrow.rotate {
  transform: rotate(180deg);
}

/* 进入动画 */
.fade-in {
  animation: fadeIn 0.4s ease;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>