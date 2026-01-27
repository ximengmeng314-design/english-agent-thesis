<template>
  <div class="modern-layout">
    
    <div class="col-left">
      <div class="card user-card">
        <div class="avatar-area">
          <div class="avatar-img">{{ currentUser.avatar || '🧑‍🎓' }}</div>
          <div class="user-info">
            <h3>{{ currentUser.nickname || '新同学' }}</h3>
            <span class="status-badge">✨ 正在进步中</span>
          </div>
        </div>
        
        <div class="progress-box">
          <div class="progress-header">
            <span>已学单词</span>
            <span class="progress-num">{{ learnedCount }}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" :style="{ width: Math.min(learnedCount, 100) + '%' }"></div>
          </div>
        </div>

        <div class="action-links">
           <div 
             v-if="currentUser.role === 'admin'" 
             class="link-item admin-btn" 
             @click="$emit('navigate', 'admin')"
           >
             <span class="icon">👨‍🏫</span> 教师后台
           </div>

           <div class="link-item" @click="$emit('navigate', 'profile')">
             <span class="icon">⚙️</span> 个人中心
           </div>
           <div class="link-item logout" @click="$emit('logout')">
             <span class="icon">🚪</span> 退出
           </div>
        </div>
      </div>

      <div class="card chat-card">
        <div class="card-header">💬 AI 语伴</div>
        <div class="chat-list" ref="chatContainer">
          <div v-for="(msg, index) in chatMessages" :key="index" :class="['msg-row', msg.role]">
            <div v-if="msg.role === 'bot'" class="chat-avatar bot-icon">🤖</div>
            <div class="chat-bubble">
              <div class="markdown-body" v-html="renderMarkdown(msg.content)"></div>
            </div>
            <div v-if="msg.role === 'user'" class="chat-avatar user-icon">Me</div>
          </div>
        </div>
        
        <div class="chat-input-area">
          <input 
            v-model="userInput" 
            @keyup.enter="handleChatSend" 
            placeholder="聊点什么..." 
            :disabled="isChatThinking" 
          />
          <button @click="handleChatSend" class="send-btn">
            <span v-if="!isChatThinking">➤</span>
            <span v-else>...</span>
          </button>
        </div>
      </div>
    </div>

    <div class="col-center">
      <div class="search-container">
        <div class="search-box">
          <span class="search-icon">🔍</span>
          <input 
            v-model="searchQuery" 
            @keyup.enter="handleSearch" 
            type="text" 
            placeholder="搜索单词..." 
          />
          <button class="search-btn" @click="handleSearch">Go</button>
        </div>
      </div>

      <div class="card banner-card">
        <div class="banner-left">
          <div class="daily-label">{{ currentWord.isRecommend ? '✨ Daily Pick' : '📖 Learning' }}</div>
          <h1 class="banner-word">{{ currentWord.text }}</h1>
          <p class="banner-meaning">{{ currentWord.meaning }}</p>
        </div>
        <div class="banner-right">
          <button class="icon-btn primary" @click="triggerDeepLearn">🚀 深入学习</button>
          <button class="icon-btn secondary" @click="playBannerAudio">🔊</button>
          <button v-if="currentWord.isRecommend" class="icon-btn text-only" @click="recommendNewWord">换一个 ↻</button>
        </div>
      </div>

      <div class="card graph-card">
        <KnowledgeGraph ref="graphRef" @node-click="handleNodeSelect" />
      </div>
    </div>

    <div class="col-right">
      <div class="story-wrapper">
        <StoryCard />
      </div>

      <div class="card detail-wrapper">
        <KnowledgeCard 
          :nodeData="selectedNode" 
          @mark-learned="handleMarkLearned" 
          @explore-node="handleSubGraphClick"
        />
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import { marked } from 'marked';

// 引入组件
import KnowledgeGraph from '../components/KnowledgeGraph.vue';
import KnowledgeCard from '../components/KnowledgeCard.vue';
import StoryCard from '../components/StoryCard.vue';

const emit = defineEmits(['logout', 'navigate']);

// --- 配置 ---
const BACKEND_URL = 'http://localhost:3000/api';
const API_URL = 'https://api.deepseek.com/chat/completions';
// ⚠️ 请确保 Key 正确，否则 AI 无法回复
const DEEPSEEK_API_KEY = 'sk-65f97e20290840eaa083456e5fcc80e5'; 

// --- 状态 ---
const currentUser = ref({});
const learnedCount = ref(0);
// 默认欢迎语
const chatMessages = ref([{ role: 'bot', content: 'Hi! 我是你的 AI 语伴。我们可以聊聊今天学了什么单词？' }]);
const userInput = ref('');
const isChatThinking = ref(false);
const searchQuery = ref('');
const selectedNode = ref(null); 
const graphRef = ref(null);
const chatContainer = ref(null);

const vocabBook = [
  { text: 'Apple', meaning: 'n. 苹果', phonetic: 'ˈæpl' },
  { text: 'Banana', meaning: 'n. 香蕉', phonetic: 'bəˈnɑːnə' },
  { text: 'Friend', meaning: 'n. 朋友', phonetic: 'frend' },
  { text: 'School', meaning: 'n. 学校', phonetic: 'skuːl' },
  { text: 'Dream', meaning: 'n. 梦想', phonetic: 'driːm' }
];
const currentWord = ref({ text: 'Loading...', meaning: '', phonetic: '', isRecommend: true });

// --- 方法 ---

const renderMarkdown = (text) => marked.parse(text || '');

// 随机推荐一个 Banner 词汇
function recommendNewWord() {
  const word = vocabBook[Math.floor(Math.random() * vocabBook.length)];
  currentWord.value = { ...word, isRecommend: true };
}

// 播放 Banner 单词读音
function playBannerAudio() {
  if (!currentWord.value.text) return;
  const u = new SpeechSynthesisUtterance(currentWord.value.text);
  u.lang = 'en-US';
  window.speechSynthesis.speak(u);
}

// Banner 点击深入学习 -> 触发图谱和右侧详情
function triggerDeepLearn() {
  const mockNode = { 
    label: currentWord.value.text, 
    chinese: currentWord.value.meaning,
    pos: 'n.', 
    phonetic: currentWord.value.phonetic
  };
  selectedNode.value = mockNode;
  if(graphRef.value) graphRef.value.executeSearch(currentWord.value.text);
}

// 图谱节点点击 -> 更新右侧和 Banner
function handleNodeSelect(data) {
  selectedNode.value = data;
  currentWord.value = { 
    text: data.label, 
    meaning: data.chinese || '暂无释义', 
    phonetic: data.phonetic || '...', 
    isRecommend: false 
  };
}

// 右侧详情卡片内部点击 -> 更新所有
function handleSubGraphClick(node) {
  selectedNode.value = node;
  currentWord.value = { 
    text: node.label, 
    meaning: node.chinese || '加载中...', 
    phonetic: node.phonetic || '...', 
    isRecommend: false 
  };
  // 可选：让图谱也聚焦
  // if(graphRef.value) graphRef.value.executeSearch(node.label);
}

// 顶部搜索框
function handleSearch() {
  if(graphRef.value) {
    const found = graphRef.value.executeSearch(searchQuery.value);
    if(!found) ElMessage.warning("图谱里没找到这个词哦");
    currentWord.value = { 
      text: searchQuery.value, 
      meaning: '搜索结果...', 
      phonetic: '...', 
      isRecommend: false 
    };
  }
}

// 🔥 核心：打卡 (接入真实后端)
async function handleMarkLearned(node) {
  if (!node || !node.label) return;
  try {
    const res = await fetch(`${BACKEND_URL}/mark_learned`, { 
      method: 'POST', 
      headers: {'Content-Type':'application/json'}, 
      body: JSON.stringify({ 
        userId: currentUser.value.id, // 必传 userId
        word: node.label 
      }) 
    });
    const data = await res.json();
    if (data.status === 'ok') {
      learnedCount.value++;
      ElMessage.success(`🎉 掌握了 ${node.label}!`);
    } else if (data.status === 'already_learned') {
      ElMessage.info('这个词你早就学会啦~');
    }
  } catch(e) { 
    ElMessage.error('无法连接服务器'); 
  }
}

// 🔥 核心：AI 聊天 (带上下文记忆 + 真实存储)
async function handleChatSend() {
  const text = userInput.value.trim();
  if(!text) return;
  
  // 1. 本地立即显示消息
  chatMessages.value.push({ role: 'user', content: text });
  
  // 2. 存入数据库
  saveChatToDB('user', text); 
  
  userInput.value = '';
  isChatThinking.value = true;
  scrollToBottom();
  
  try {
    let reply = '';
    
    if (!DEEPSEEK_API_KEY) {
        await new Promise(r => setTimeout(r, 1000));
        reply = `模拟回复: (请配置 API Key 以获得真实 AI 回复)`;
    } else {
        // 🔥 整理历史记录 (取最近10条作为上下文)
        const historyContext = chatMessages.value.slice(-10).map(msg => ({
          role: msg.role === 'bot' ? 'assistant' : 'user',
          content: msg.content
        }));

        const res = await fetch(API_URL, {
          method: 'POST', 
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
          body: JSON.stringify({ 
            model: "deepseek-chat", 
            messages: [
              { 
                role: "system", 
                content: "你是一个小学英语助教。请用简单、鼓励的语言回复。解释单词时结合中文意思和例句。如果用户要求翻译上下文，请参考历史对话。" 
              }, 
              ...historyContext // 注入记忆
            ] 
          })
        });
        const data = await res.json();
        reply = data.choices[0].message.content;
    }
    
    chatMessages.value.push({ role: 'bot', content: reply });
    saveChatToDB('bot', reply); 

  } catch(e) { 
    console.error(e);
    chatMessages.value.push({ role: 'bot', content: 'AI 好像掉线了... 📡' }); 
  } finally { 
    isChatThinking.value = false; 
    scrollToBottom(); 
  }
}

async function saveChatToDB(role, content) {
  try {
    await fetch(`${BACKEND_URL}/save`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ 
        userId: currentUser.value.id, 
        role, 
        content 
      })
    });
  } catch(e) { console.error("保存聊天失败"); }
}

function scrollToBottom() { 
  nextTick(() => { if(chatContainer.value) chatContainer.value.scrollTop = chatContainer.value.scrollHeight; }); 
}

// 🔥 初始化：加载用户数据、真实进度、真实聊天历史
onMounted(async () => {
  recommendNewWord();
  
  const storedUser = localStorage.getItem('user');
  if (storedUser) {
    currentUser.value = JSON.parse(storedUser);
    const uid = currentUser.value.id;

    // 获取进度
    try { 
      const res = await fetch(`${BACKEND_URL}/progress?userId=${uid}`); 
      const d = await res.json(); 
      learnedCount.value = d.length; 
    } catch(e) {}

    // 获取历史
    try { 
      const res = await fetch(`${BACKEND_URL}/history?userId=${uid}`); 
      const d = await res.json(); 
      if (d.length > 0) {
        chatMessages.value = d.map(item => ({
          role: item.role === 'bot' ? 'bot' : 'user', 
          content: item.content
        }));
      }
      scrollToBottom();
    } catch(e) {}
  }
});
</script>

<style scoped>
/* ================= 现代配色变量 ================= */
:root {
  --primary-color: #6c5ce7;       
  --primary-light: #a29bfe;
  --accent-color: #00cec9;       
  --bg-color: #dfe6e9;            
  --card-bg: #ffffff;
  --text-main: #2d3436;
  --text-sub: #636e72;
  --border-radius: 16px;
  --shadow-sm: 0 4px 6px rgba(0,0,0,0.05);
  --shadow-md: 0 8px 15px rgba(0,0,0,0.1);
}

.modern-layout {
  display: flex;
  height: 100vh;
  padding: 20px;
  gap: 24px; 
  background: #f0f2f5; 
  font-family: 'Inter', 'PingFang SC', sans-serif;
  color: #2d3436;
  box-sizing: border-box;
}

.col-left { flex: 0 0 280px; display: flex; flex-direction: column; gap: 20px; }
.col-center { flex: 1; display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.col-right { flex: 0 0 360px; display: flex; flex-direction: column; gap: 20px; height: 100%; overflow: hidden;} 

.card {
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
  transition: transform 0.2s, box-shadow 0.2s;
  overflow: hidden;
  border: 1px solid rgba(0,0,0,0.02);
}
.card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
}

.user-card { padding: 24px; background: white; border: none; }
.avatar-area { display: flex; align-items: center; gap: 15px; margin-bottom: 20px; }
.avatar-img { 
  width: 54px; height: 54px; 
  background: linear-gradient(135deg, #a29bfe, #6c5ce7); 
  color: white; border-radius: 50%; 
  display: flex; align-items: center; justify-content: center; 
  font-size: 24px; border: none; 
}
.user-info h3 { margin: 0 0 5px 0; font-size: 18px; font-weight: 700; }
.status-badge { background: #e0f7fa; color: #0097a7; font-size: 11px; padding: 2px 8px; border-radius: 10px; }

.progress-header { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; color: #636e72; }
.progress-track { height: 8px; background: #f1f2f6; border-radius: 4px; overflow: hidden; }
.progress-fill { height: 100%; background: linear-gradient(90deg, #00cec9, #6c5ce7); border-radius: 4px; }

.action-links { margin-top: 25px; border-top: 1px solid #f1f2f6; padding-top: 15px; display: flex; flex-direction: column; gap: 10px; }
.link-item { font-size: 13px; color: #636e72; cursor: pointer; transition: 0.2s; display: flex; align-items: center; gap: 10px; padding: 5px; border-radius: 5px; }
.link-item:hover { color: #6c5ce7; background: #f8f9fa; }
.admin-btn { color: #d35400; font-weight: bold; background: #fff3e0; }

.chat-card { flex: 1; display: flex; flex-direction: column; border: none; background: white;}
.card-header { padding: 15px; border-bottom: 1px solid #f1f2f6; font-weight: 600; color: #6c5ce7; }
.chat-list { flex: 1; padding: 15px; background: #fafafa; overflow-y: auto; }
.chat-bubble { background: white; box-shadow: 0 2px 5px rgba(0,0,0,0.03); color: #2d3436; border-radius: 12px; padding: 10px 14px; max-width: 80%; }
.msg-row.user .chat-bubble { background: #6c5ce7; color: white; }
.chat-input-area { padding: 12px; background: white; display: flex; gap: 10px; }
.chat-input-area input { background: #f1f2f6; border: none; padding: 10px 15px; border-radius: 20px; width: 100%; }
.send-btn { background: #6c5ce7; color: white; border: none; border-radius: 50%; width: 36px; height: 36px; cursor: pointer; transition: 0.2s; }
.send-btn:hover { background: #5649c0; transform: scale(1.05); }

.search-container { margin-bottom: 5px; }
.search-box { 
  background: white; border-radius: 50px; padding: 5px 20px; 
  display: flex; align-items: center; 
  box-shadow: 0 4px 15px rgba(0,0,0,0.05); 
  border: 1px solid transparent;
  transition: 0.3s;
}
.search-box:focus-within { border-color: #a29bfe; box-shadow: 0 6px 20px rgba(108, 92, 231, 0.15); }
.search-box input { border: none; font-size: 16px; padding: 12px; flex: 1; outline: none; }
.search-btn { background: #2d3436; color: white; border: none; padding: 8px 20px; border-radius: 20px; cursor: pointer; font-weight: 600; }

.banner-card { 
  background: linear-gradient(120deg, #6c5ce7, #81ecec); 
  color: white; padding: 25px; 
  display: flex; justify-content: space-between; align-items: center; 
  border: none;
}
.daily-label { font-size: 12px; opacity: 0.9; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 5px; }
.banner-word { font-size: 32px; margin: 0; font-weight: 800; letter-spacing: -0.5px; }
.banner-meaning { opacity: 0.9; font-size: 15px; margin-top: 5px; }
.icon-btn { border: none; padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; transition: 0.2s; margin-left: 8px;}
.icon-btn.primary { background: white; color: #6c5ce7; }
.icon-btn.primary:hover { background: #f0f0f0; }
.icon-btn.secondary { background: rgba(255,255,255,0.2); color: white; }
.icon-btn.text-only { background: transparent; color: rgba(255,255,255,0.8); }

.graph-card { flex: 1; border: none; min-height: 400px; position: relative; }

.story-wrapper { flex: 0 0 auto; }
.detail-wrapper { flex: 1; display: flex; flex-direction: column; overflow: hidden; border: none;}

:deep(.markdown-body p) { margin-bottom: 5px; }
:deep(.markdown-body strong) { color: #d32f2f; background: #fff3e0; padding: 0 2px; }
</style>