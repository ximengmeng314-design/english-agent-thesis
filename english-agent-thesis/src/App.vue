<template>
  <div class="app-layout">
    
    <aside class="sidebar-left">
      <div class="card user-info">
        <div class="avatar-placeholder">👦</div>
        <div class="info-text">
          <h3>用户信息</h3>
          <p>学习进度: 3/24</p>
          <div class="progress-bar"><div class="fill" style="width: 15%"></div></div>
        </div>
      </div>
      
      <div class="card chat-box">
        <div class="chat-header">
          <span class="bot-avatar">🤖</span>
          <span class="bot-name">Bot</span>
          <span class="status-dot"></span>
        </div>

        <div class="chat-messages" ref="chatContainer">
          <div v-for="(msg, index) in chatMessages" :key="index" :class="['msg-row', msg.role]">
            <div v-if="msg.role === 'bot'" class="avatar small">🤖</div>
            <div class="bubble">
              <div v-if="msg.thinking" class="typing"><span>.</span><span>.</span><span>.</span></div>
              <div v-else v-html="msg.content"></div>
            </div>
            <div v-if="msg.role === 'user'" class="avatar small user">🧑‍🎓</div>
          </div>
        </div>

        <div class="chat-input">
          <input 
            v-model="userInput" 
            @keyup.enter="handleChatSend" 
            type="text" 
            placeholder="问问 Bot (如: 想学Sleep)..." 
            :disabled="isChatThinking"
          />
          <button @click="handleChatSend" :disabled="isChatThinking">发送</button>
        </div>
      </div>
    </aside>

    <main class="main-content">
      <div class="search-header">
        <input v-model="searchQuery" @keyup.enter="handleSearch" type="text" placeholder="输入单词搜索..." />
        <button @click="handleSearch">查询 🔍</button>
      </div>

      <div class="graph-wrapper">
        <KnowledgeGraph ref="graphRef" @node-click="handleNodeSelect" />
      </div>
    </main>

    <aside class="sidebar-right">
      <div class="card story-box">
        <div class="story-header">
          <span class="icon">📖</span><h3>随机英语小故事</h3><button class="refresh-btn">🔄</button>
        </div>
        <div class="story-content">
          <h4>The Little Bear's Nap</h4>
          <p>Long long ago, there was a little bear named Ted. He loved to <b>sleep</b>...</p>
        </div>
      </div>

      <div class="card detail-box ai-style">
        <div class="detail-header-static"><span class="icon">🧠</span><h3>知识点解析</h3></div>
        <div v-if="!selectedNode" class="empty-state"><div class="empty-icon">👈</div><p>点击图谱<br/>查看 AI 百科</p></div>
        <div v-else-if="isProcessing" class="processing-state"><div class="loading-spinner"></div><p>正在查阅...</p></div>
        <div v-else class="node-content">
          <div class="node-header">
            <span class="main-title">{{ selectedNode.label }}</span>
            <span class="sub-title" v-if="selectedNode.cn">{{ selectedNode.cn }}</span>
            <span class="type-tag">{{ translateType(selectedNode.type) }}</span>
          </div>
          <div class="ai-body"><div class="ai-text" v-html="aiContent"></div></div>
        </div>
      </div>

      <div class="action-footer">
        <button v-if="isMainWord" class="btn-learned" @click="markLearned">
          <span class="icon">✅</span> 我学会了 <strong>{{ selectedNode?.label }}</strong>
        </button>
      </div>
    </aside>

  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch } from 'vue';
import KnowledgeGraph from './components/KnowledgeGraph.vue';

// ================= 配置 =================
const DEEPSEEK_API_KEY = 'sk-65f97e20290840eaa083456e5fcc80e5'; 
const API_URL = 'https://api.deepseek.com/chat/completions';

// ================= 状态 =================
const graphRef = ref(null);
const selectedNode = ref(null);
const isProcessing = ref(false); // 右侧详情生成状态
const aiContent = ref('');
const searchQuery = ref('');

// 🤖 Bot 聊天相关状态
const userInput = ref('');
const isChatThinking = ref(false);
const chatContainer = ref(null);
const chatMessages = ref([
  { role: 'bot', content: '你好呀！我是 <strong>Bot</strong> 🤖<br/>你想了解图谱里的哪个单词？如果不知道，我可以给你推荐哦！' }
]);

// ================= 🧠 核心：Bot 智能对话逻辑 =================

async function handleChatSend() {
  const text = userInput.value.trim();
  if (!text) return;

  // 1. 用户消息上屏
  chatMessages.value.push({ role: 'user', content: text });
  userInput.value = '';
  scrollToBottom();

  // 2. Bot 思考占位
  isChatThinking.value = true;
  chatMessages.value.push({ role: 'bot', thinking: true });
  scrollToBottom();

  // 3. 🕵️‍♂️ 知识图谱检索 (Bot 的“眼睛”)
  // 我们尝试在图谱中搜索用户提到的词
  const searchResult = graphRef.value?.findNodeByName(text); // 需要在子组件暴露此方法
  
  // 4. 获取推荐词 (以防没找到，或者用于追问)
  const randomSuggestions = graphRef.value?.getRandomNodes(3) || [];
  const suggestionNames = randomSuggestions.map(n => n.label).join(', ');

  // 5. 调用 DeepSeek 生成回复
  try {
    const reply = await callBotAPI(text, searchResult, suggestionNames);
    
    // 移除思考动画，添加真实回复
    chatMessages.value.pop();
    chatMessages.value.push({ role: 'bot', content: reply });
    
    // 如果找到了，顺便帮用户定位一下 (贴心服务)
    if (searchResult) {
      graphRef.value.executeSearch(searchResult.label);
    }

  } catch (err) {
    chatMessages.value.pop();
    chatMessages.value.push({ role: 'bot', content: '哎呀，我的信号好像不太好... 📡' });
  } finally {
    isChatThinking.value = false;
    scrollToBottom();
  }
}

// 🚀 Bot 的大脑 (DeepSeek 接口)
// 🚀 Bot 的大脑 (带记忆版)
// 🚀 Bot 的大脑 (智能判断版)
async function callBotAPI(userText, foundNode, suggestions) {
  let systemPrompt = "";
  
  // === 情况 A：图谱里找到了 (支持中文搜英文) ===
  if (foundNode) {
    systemPrompt = `你叫 Bot，是小学生的英语玩伴。
    【现状】：用户输入了 "${userText}"。
    【搜索结果】：在知识库中找到了单词 "${foundNode.label}" (中文: ${foundNode.cn})。
    【原文知识】：${foundNode.detail || '暂无'}。
    
    请按以下逻辑回复：
    1. **确认对应关系**：如果用户输的是中文(如“睡觉”)，你要说“想要了解【睡觉】吗？它的英文是 **Sleep** 哦！”
    2. **简单讲解**：用一句话介绍这个词。
    3. **引导提问**：基于图谱关系提出一个有趣的问题（如“想知道它的过去式吗？”）。
    
    语气：惊喜、夸奖、可爱。`;
  } 
  
  // === 情况 B：图谱里没找到 (可能是闲聊，也可能是真没找到) ===
  else {
    systemPrompt = `你叫 Bot，是小学生的 AI 助手。
    【现状】：用户输入了 "${userText}"。
    【搜索结果】：知识库里**没有**直接匹配的词节点。
    
    【你的任务 - 请自行判断用户的意图】：
    
    👉 **情况 1：如果是问候/闲聊** (如 "你好", "笨蛋", "你会什么", "早上好")：
       - 请正常聊天，卖个萌，介绍一下自己能教英语单词。
       - **不要**推荐单词，也不要说“抱歉我没学会”。
    
    👉 **情况 2：如果是查询英语单词** (如 "直升机怎么说", "我想学apple")：
       - 委婉地告诉小朋友，图谱里暂时还没有收录这个词。
       - 此时必须使用推荐词列表：${suggestions}。
       - 问他：“不过我们可以先学学这些有趣的词...”
       
    语气：机灵、亲切。`;
  }

  // 构建历史记录 (保持记忆)
  const history = chatMessages.value
    .filter(msg => !msg.thinking)
    .slice(-6)
    .map(msg => ({
      role: msg.role === 'bot' ? 'assistant' : 'user',
      content: msg.content.replace(/<[^>]+>/g, '')
    }));

  const messagesToSend = [
    { role: "system", content: systemPrompt },
    ...history
  ];

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: messagesToSend,
      temperature: 0.8, // 稍微高一点，让闲聊更自然
      max_tokens: 300
    })
  });

  if (!response.ok) throw new Error("API Error");
  const data = await response.json();
  return data.choices[0].message.content;
}

// 辅助：滚动到底部
function scrollToBottom() {
  nextTick(() => {
    if (chatContainer.value) chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
  });
}

// ========translateType========= 右侧 & 中间逻辑 (保持不变) =================

async function handleNodeSelect(data) {
  selectedNode.value = data;
  isProcessing.value = true;
  aiContent.value = '';
  try {
    aiContent.value = await callDetailAPI(data);
  } catch (error) { aiContent.value = "加载失败"; } 
  finally { isProcessing.value = false; }
}

// 右侧详情的 AI 接口 (仅改写，不闲聊)
async function callDetailAPI(node) {
  const systemPrompt = `你是一个少儿科普编辑。将输入数据改写成小学生能懂的百科短文。
  严禁对话，严禁出现"你好"。直接输出 HTML 内容。
  使用 <p> 分段，<strong> 高亮重点。`;
  
  const userPrompt = `改写：${node.label} (${node.cn})。定义：${node.detail}。Tips：${node.tip}`;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${DEEPSEEK_API_KEY}` },
    body: JSON.stringify({ model: "deepseek-chat", messages: [{role:"system", content:systemPrompt}, {role:"user", content:userPrompt}], temperature: 0.5 })
  });
  const data = await response.json();
  return data.choices[0].message.content.replace(/```html|```/g, '');
}

// 搜索框联动：搜索不仅定位图谱，还触发 Bot 说话
function handleSearch() {
  if (!searchQuery.value.trim()) return;
  
  // 1. 图谱定位
  const found = graphRef.value.executeSearch(searchQuery.value);
  
  // 2. Bot 主动搭话 (模拟用户发了一条消息)
  if (found) {
    userInput.value = `我搜了 ${searchQuery.value}`;
    handleChatSend(); // 触发 Bot 逻辑
  } else {
    // 没找到，也触发 Bot，让 Bot 说“没找到”并推荐
    userInput.value = searchQuery.value;
    handleChatSend();
  }
}

const isMainWord = computed(() => selectedNode.value?.type === 'Word');
function translateType(type) { const map = {
    'Word': '单词卡',       // Word -> 单词卡
    'Unit': '单元',         // Unit -> 单元
    'Root': '大本营',       // Root -> 大本营
    'Concept': '魔法规则',   // Concept (语法) -> 魔法规则
    'Form': '变身形态',     // Form -> 变身形态
    'Definition': '中文意思',// Definition -> 中文意思
    'Phrase': '常用短语',    // Phrase -> 常用短语
    'Sentence': '例句',      // Sentence -> 例句
    'Section': '知识地图',   // Section -> 知识地图
    'Category': '分类'       // Category -> 分类
  };
  // 如果没有匹配到，就显示“知识点”
  return map[type] || '知识点'; } // 简化
function markLearned() { alert("Get!"); }
</script>

<style>
/* 全局 */
body, html { margin: 0; padding: 0; height: 100%; background-color: #f0f4f8; font-family: 'PingFang SC', sans-serif; }
#app { height: 100vh; }
</style>

<style scoped>
/* ================= 全局布局与滚动条美化 ================= */
.app-layout { 
  display: flex; 
  height: 100vh; 
  padding: 24px; 
  gap: 24px; 
  box-sizing: border-box; 
  background-color: #f4f8fb; /* 更柔和的背景灰蓝 */
}

/* 全局卡片基础样式 - 增加圆角和柔光阴影 */
.card { 
  background: white; 
  border-radius: 24px; 
  padding: 20px; 
  box-shadow: 0 10px 30px rgba(0,0,0,0.04), 0 2px 8px rgba(0,0,0,0.02); 
  border: 1px solid rgba(255,255,255,0.8);
  transition: transform 0.3s ease;
}

/* 隐藏丑陋的默认滚动条，改用细条 */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #e0e0e0; border-radius: 10px; }
::-webkit-scrollbar-thumb:hover { background: #bdbdbd; }

/* ================= 左侧：Bot 聊天区 ================= */
.sidebar-left { 
  width: 300px; /* 稍微加宽一点，聊天更舒服 */
  display: flex; 
  flex-direction: column; 
  gap: 20px; 
}

.user-info { 
  display: flex; 
  align-items: center; 
  gap: 15px; 
  background: linear-gradient(135deg, #ffffff, #f0f7ff);
}
.avatar-placeholder { 
  width: 54px; height: 54px; 
  background: #fff3e0; 
  color: #ffb74d;
  border-radius: 50%; 
  display: flex; align-items: center; justify-content: center; 
  font-size: 28px; 
  box-shadow: 0 4px 10px rgba(255, 183, 77, 0.2);
  border: 3px solid #fff;
}
.info-text h3 { margin: 0 0 4px 0; font-size: 16px; color: #37474f; }
.info-text p { margin: 0; font-size: 12px; color: #90a4ae; }
.progress-bar { height: 8px; background: #eceff1; border-radius: 4px; margin-top: 6px; overflow: hidden; }
.fill { height: 100%; background: linear-gradient(90deg, #66bb6a, #43a047); border-radius: 4px; }

.chat-box { 
  flex: 1; 
  display: flex; flex-direction: column; 
  padding: 0; 
  overflow: hidden; 
  border: none; /* 去掉边框 */
  background: #ffffff;
}

.chat-header { 
  padding: 16px 20px; 
  background: #fff; 
  display: flex; align-items: center; gap: 10px; 
  border-bottom: 1px solid #f0f0f0;
}
.bot-avatar { font-size: 26px; }
.bot-name { font-weight: 800; color: #37474f; font-size: 16px; letter-spacing: 0.5px; }
.status-dot { 
  width: 10px; height: 10px; 
  background: #00e676; 
  border-radius: 50%; 
  margin-left: auto; 
  box-shadow: 0 0 8px rgba(0, 230, 118, 0.6); 
  animation: pulse 2s infinite;
}
@keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }

.chat-messages { 
  flex: 1; 
  overflow-y: auto; 
  padding: 20px; 
  background: #fcfcfc; /* 极淡的灰白，区分输入区 */
  display: flex; flex-direction: column; gap: 18px; 
}

.msg-row { display: flex; gap: 12px; align-items: flex-end; }
.msg-row.user { flex-direction: row-reverse; }

.avatar.small { 
  width: 36px; height: 36px; 
  background: #ffffff; 
  border-radius: 50%; 
  display: flex; align-items: center; justify-content: center; 
  font-size: 20px; 
  box-shadow: 0 2px 6px rgba(0,0,0,0.08);
  border: 1px solid #f0f0f0;
}
.avatar.small.user { background: #fff3e0; border-color: #ffe0b2; }

/* 气泡美化 */
.bubble { 
  max-width: 80%; 
  padding: 12px 16px; 
  border-radius: 18px; 
  font-size: 14px; 
  line-height: 1.6; 
  box-shadow: 0 2px 5px rgba(0,0,0,0.03); 
  position: relative;
}
/* Bot 气泡：左下角有个小尖角 */
.msg-row.bot .bubble { 
  background: white; 
  border-bottom-left-radius: 4px; 
  color: #37474f; 
  border: 1px solid #f0f0f0;
}
/* User 气泡：右下角有个小尖角，渐变色 */
.msg-row.user .bubble { 
  background: linear-gradient(135deg, #42a5f5, #1976d2); 
  color: white; 
  border-bottom-right-radius: 4px;
  box-shadow: 0 4px 10px rgba(66, 165, 245, 0.3);
}

.chat-input { 
  padding: 16px; 
  background: white; 
  border-top: 1px solid #f5f5f5; 
  display: flex; gap: 10px; 
}
.chat-input input { 
  flex: 1; 
  padding: 12px 18px; 
  border: 2px solid #f0f2f5; 
  background: #f9f9f9;
  border-radius: 30px; 
  outline: none; 
  font-size: 14px; 
  transition: all 0.3s;
}
.chat-input input:focus { 
  background: white; 
  border-color: #42a5f5; 
  box-shadow: 0 0 0 3px rgba(66, 165, 245, 0.1);
}
.chat-input button { 
  padding: 0 24px; 
  background: linear-gradient(135deg, #42a5f5, #1976d2); 
  color: white; 
  border: none; 
  border-radius: 30px; 
  font-size: 14px; 
  font-weight: bold;
  cursor: pointer; 
  transition: transform 0.1s;
}
.chat-input button:active { transform: scale(0.95); }
.chat-input button:disabled { background: #e0e0e0; cursor: not-allowed; }

/* 思考动画 */
.typing { display: flex; align-items: center; gap: 4px; height: 20px; }
.typing span { width: 5px; height: 5px; background: #b0bec5; border-radius: 50%; animation: bounce 1.2s infinite ease-in-out; }
.typing span:nth-child(2) { animation-delay: 0.2s; }
.typing span:nth-child(3) { animation-delay: 0.4s; }

/* ================= 中间：搜索与图谱 ================= */
.main-content { flex: 1; display: flex; flex-direction: column; gap: 20px; }

.search-header { display: flex; gap: 12px; }
.search-header input { 
  flex: 1; 
  padding: 14px 20px; 
  border: none;
  background: white;
  border-radius: 16px; 
  box-shadow: 0 4px 15px rgba(0,0,0,0.03);
  font-size: 15px; 
  transition: all 0.3s;
}
.search-header input:focus { 
  box-shadow: 0 8px 25px rgba(66, 165, 245, 0.15); 
  color: #1565c0;
}
.search-header button {
  padding: 0 25px;
  border-radius: 16px;
  background: white;
  border: 1px solid #e3f2fd;
  color: #1976d2;
  font-weight: bold;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0,0,0,0.03);
  transition: all 0.2s;
}
.search-header button:hover { background: #f1f8ff; border-color: #2196f3; }

.graph-wrapper { 
  flex: 1; 
  background: white; 
  border-radius: 24px; 
  box-shadow: 0 10px 30px rgba(0,0,0,0.05); /* 更深的阴影提升层次感 */
  position: relative; 
  overflow: hidden; 
  border: 1px solid rgba(0,0,0,0.03);
}

/* ================= 右侧：故事与AI知识 ================= */
.sidebar-right { 
  width: 300px; 
  display: flex; 
  flex-direction: column; 
  gap: 20px; 
}

/* 1. 故事盒子 (暖色调书本风) */
.story-box { 
  flex: 0 0 32%; 
  display: flex; flex-direction: column; 
  background: linear-gradient(145deg, #fffde7, #ffffff); /* 羊皮纸微渐变 */
  border: 1px solid #fff59d;
  position: relative;
  overflow: hidden;
}
/* 增加一个书本的装饰条 */
.story-box::before {
  content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 6px;
  background: #fbc02d; border-radius: 4px 0 0 4px;
}
.story-header { 
  display: flex; justify-content: space-between; align-items: center; 
  margin-bottom: 12px; color: #f9a825; font-weight: 800; font-size: 15px;
  padding-left: 10px; /* 让出装饰条的位置 */
}
.refresh-btn { 
  width: 28px; height: 28px; border-radius: 50%; background: #fff; 
  border: 1px solid #fff9c4; color: #fbc02d; cursor: pointer; display: flex; align-items: center; justify-content: center;
  transition: transform 0.3s;
}
.refresh-btn:hover { transform: rotate(180deg); background: #fffde7; }

.story-content { 
  flex: 1; overflow-y: auto; 
  font-size: 14px; line-height: 1.7; color: #5d4037; 
  font-family: 'Comic Sans MS', 'Chalkboard SE', sans-serif; /* 童趣字体 */
  padding-left: 10px; padding-right: 5px;
}
.story-content h4 { margin: 0 0 8px 0; color: #3e2723; font-size: 16px; }

/* 2. AI 详情盒子 (冷色调科技风) */
.detail-box.ai-style {
  flex: 1; 
  display: flex; flex-direction: column; 
  background: linear-gradient(180deg, #ffffff 0%, #f4faff 100%);
  border: 1px solid #e3f2fd;
}
.detail-header-static { 
  margin-bottom: 12px; font-weight: 800; color: #1565c0; font-size: 16px;
  display: flex; align-items: center; gap: 8px; 
  padding-bottom: 10px; border-bottom: 2px dashed #e3f2fd;
}

.node-content { flex: 1; overflow-y: auto; padding-right: 5px; }
.node-header { margin-bottom: 15px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.main-title { font-size: 24px; font-weight: 800; color: #1a237e; letter-spacing: -0.5px; }
.sub-title { font-size: 14px; color: #7986cb; background: #e8eaf6; padding: 2px 8px; border-radius: 6px;}

/* 漂亮的标签 */
.type-tag {
  font-size: 11px;
  background: linear-gradient(135deg, #FF9800, #F57C00);
  color: white;
  padding: 3px 10px;
  border-radius: 12px;
  font-weight: bold;
  box-shadow: 0 2px 5px rgba(245, 124, 0, 0.3);
  transform: translateY(-2px);
}

/* AI 文本排版 */
.ai-body {
  background: white;
  padding: 15px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.02);
  border: 1px solid #f5f5f5;
}
:deep(.ai-text) { font-size: 14px; line-height: 1.8; color: #455a64; }
:deep(strong) { color: #d84315; background: rgba(255, 87, 34, 0.08); padding: 0 4px; border-radius: 4px; }
:deep(p) { margin-bottom: 12px; text-align: justify; }

/* 状态占位符 */
.empty-state, .processing-state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #90caf9; text-align: center; }
.empty-icon { font-size: 40px; margin-bottom: 10px; animation: float 3s ease-in-out infinite; }
@keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

.loading-spinner { width: 30px; height: 30px; border: 4px solid #e3f2fd; border-top: 4px solid #448aff; border-radius: 50%; animation: spin 1s linear infinite; margin-bottom: 15px; }

/* 底部按钮 */
.action-footer { margin-top: 15px; }
.btn-learned { 
  width: 100%; 
  padding: 14px; 
  background: linear-gradient(135deg, #42a5f5, #1e88e5); 
  color: white; 
  border: none; 
  border-radius: 16px; /* 更圆 */
  font-weight: bold; 
  font-size: 16px;
  cursor: pointer; 
  display: flex; align-items: center; justify-content: center; gap: 8px; 
  box-shadow: 0 6px 20px rgba(33, 150, 243, 0.3);
  transition: all 0.2s;
}
.btn-learned:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(33, 150, 243, 0.4); }
.btn-learned:active { transform: scale(0.98); }
</style>