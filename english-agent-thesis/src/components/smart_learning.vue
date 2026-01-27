<template>
  <div class="smart-learning-container">
    
    <div class="graph-area">
      <KnowledgeGraph 
        ref="graphRef" 
        @node-click="handleNodeClick" 
      />
      
      <div class="search-bar">
        <input 
          v-model="searchQuery" 
          @keyup.enter="handleSearch"
          placeholder="🔍 搜单词 (例如: apple)..." 
        />
        <button @click="handleSearch">GO</button>
      </div>
    </div>

    <div class="learning-sidebar" :class="{ 'has-data': selectedNode }">
      
      <div v-if="!selectedNode" class="empty-tip">
        <div class="icon">👈</div>
        <p>点击左侧图谱<br>查看智能解析</p>
      </div>

      <div v-else-if="selectedNode.type === 'Word'" class="content-panel">
        <div class="word-header">
          <h2>{{ selectedNode.label }}</h2>
          <span class="phonetic" v-if="selectedNode.phonetic">/{{ selectedNode.phonetic }}/</span>
          <button class="audio-btn" @click="playAudio(selectedNode.label)">🔊</button>
        </div>
        
        <div class="meaning">{{ selectedNode.cn }}</div>

        <div class="knowledge-cards">
          <div class="card semantics">
            <div class="card-title">💡 巧记 (Meaning)</div>
            <div class="card-body">{{ selectedNode.tip || '试着描述它的颜色或形状？' }}</div>
          </div>

          <div class="card syntax">
            <div class="card-title">🧩 变形 (Form)</div>
            <div class="card-body">
              <span v-if="selectedNode.detail && selectedNode.detail !== selectedNode.cn">{{ selectedNode.detail }}</span>
              <span v-else>它是单数还是复数？</span>
            </div>
          </div>

          <div class="card pragmatics">
            <div class="card-title">🗣️ 运用 (Use)</div>
            <div class="card-body">
              <div class="challenge">🎯 挑战：用 "{{ selectedNode.label }}" 造个句子！</div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="topic-panel">
        <h3>{{ selectedNode.label }}</h3>
        <span class="tag">主题家族</span>
        <p>该主题下包含多个核心词汇。</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import KnowledgeGraph from './KnowledgeGraph.vue'; // 确保路径正确

const graphRef = ref(null);
const searchQuery = ref('');
const selectedNode = ref(null);

const handleNodeClick = (node) => { selectedNode.value = node; };

const handleSearch = () => {
  if (!searchQuery.value) return;
  const found = graphRef.value.executeSearch(searchQuery.value);
  if (!found) alert("未找到该内容");
  searchQuery.value = '';
};

const playAudio = (text) => {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  window.speechSynthesis.speak(u);
};
</script>

<style scoped>
/* 核心修改：改为相对定位，宽高 100% 填满父容器 */
.smart-learning-container {
  display: flex;
  width: 100%;
  height: 100%; /* 依赖父容器高度 */
  background: white;
  border: 1px solid #eee; /* 加个边框防止混淆 */
  border-radius: 8px;
  overflow: hidden;
  position: relative;
}

.graph-area {
  flex: 1;
  position: relative;
  background: #fafafa;
}

/* 搜索框样式微调 */
.search-bar {
  position: absolute;
  top: 15px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(255,255,255,0.9);
  padding: 5px 10px;
  border-radius: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  display: flex;
  gap: 5px;
}
.search-bar input { border: 1px solid #ddd; border-radius: 15px; padding: 4px 10px; outline: none; width: 150px;}
.search-bar button { background: #448AFF; color: white; border: none; border-radius: 15px; padding: 4px 10px; cursor: pointer; }

/* 侧边栏样式 */
.learning-sidebar {
  width: 300px; /* 固定宽度 */
  background: #fff;
  border-left: 1px solid #eee;
  padding: 15px;
  overflow-y: auto;
  box-shadow: -2px 0 10px rgba(0,0,0,0.02);
}

.empty-tip { text-align: center; color: #999; margin-top: 50px; }
.icon { font-size: 40px; margin-bottom: 10px; }

.word-header { display: flex; align-items: center; gap: 10px; margin-bottom: 5px; }
.word-header h2 { margin: 0; color: #333; }
.phonetic { color: #666; font-size: 13px; font-family: Arial; }
.audio-btn { background: none; border: 1px solid #ddd; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; font-size: 12px; }

.meaning { font-size: 16px; font-weight: bold; color: #448AFF; margin-bottom: 15px; }

.knowledge-cards { display: flex; flex-direction: column; gap: 10px; }
.card { border: 1px solid #f0f0f0; border-radius: 8px; overflow: hidden; }
.card-title { font-size: 12px; font-weight: bold; padding: 5px 10px; background: #f9f9f9; border-bottom: 1px solid #f0f0f0; }
.card-body { padding: 10px; font-size: 13px; color: #555; line-height: 1.4; }

/* 颜色区分 */
.semantics .card-title { color: #F57F17; background: #FFFDE7; }
.syntax .card-title { color: #1565C0; background: #E3F2FD; }
.pragmatics .card-title { color: #2E7D32; background: #E8F5E9; }

.challenge { color: #2E7D32; font-weight: bold; }
.topic-panel { text-align: center; padding-top: 30px; }
.tag { background: #673AB7; color: white; padding: 2px 8px; border-radius: 10px; font-size: 12px; }
</style>