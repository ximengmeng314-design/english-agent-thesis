<template>
  <div class="knowledge-card-container">
    <div v-if="!nodeData" class="empty-state">
      <div class="empty-img">🪐</div>
      <p>点击图谱节点，开启探索之旅</p>
    </div>

    <div v-else class="content-wrapper">
      <div class="card-header">
        <div class="word-main">
          <h2>{{ nodeData.label }}</h2>
          <div class="badges">
            <span class="phonetic" v-if="nodeData.phonetic">/{{ nodeData.phonetic }}/</span>
            <span class="pos-tag" v-if="nodeData.pos">{{ nodeData.pos }}</span>
          </div>
        </div>
        <button class="play-btn" @click="playAudio">🔊</button>
      </div>

      <div class="tabs-header">
        <div 
          class="tab-item" 
          :class="{ active: currentTab === 'meaning' }"
          @click="currentTab = 'meaning'"
        >👀 释义</div>
        <div 
          class="tab-item" 
          :class="{ active: currentTab === 'usage' }"
          @click="currentTab = 'usage'"
        >✍️ 用法</div>
        <div 
          class="tab-item" 
          :class="{ active: currentTab === 'graph' }"
          @click="currentTab = 'graph'"
        >🕸️ 关系</div>
      </div>

      <div class="tab-content">
        
        <div v-if="currentTab === 'meaning'" class="tab-pane fade-in">
          <div class="section-block">
             <div class="illustration-placeholder">🎨 漫画</div>
             <div class="cn-meaning">{{ nodeData.chinese || '暂无释义' }}</div>
             <div class="en-meaning">{{ nodeData.meaning_en }}</div>
          </div>
          
          <div class="section-block" v-if="nodeData.example_en">
            <h4 class="sub-title">例句</h4>
            <div class="example-box">
              <p class="ex-en" v-html="highlightWord(nodeData.example_en, nodeData.label)"></p>
              <p class="ex-cn">{{ nodeData.example_cn }}</p>
            </div>
          </div>

          <div class="ai-box">
            <div class="ai-title">🤖 AI 讲解</div>
            <div class="ai-text markdown-body" v-if="aiContent" v-html="renderedAiContent"></div>
            <div v-else class="ai-loading">正在生成深度讲解...</div>
          </div>
        </div>

        <div v-if="currentTab === 'usage'" class="tab-pane fade-in">
          <div class="info-grid">
             <div class="info-item" v-if="nodeData.morphology">
               <span class="label">变形</span>
               <span class="val">{{ nodeData.morphology }}</span>
             </div>
             <div class="info-item" v-if="nodeData.pragmatic_tag">
               <span class="label">场景</span>
               <span class="val tag">{{ nodeData.pragmatic_tag }}</span>
             </div>
          </div>
          
          <div class="section-block" v-if="nodeData.memory_tip">
            <h4 class="sub-title">💡 记忆锦囊</h4>
            <p class="memory-text">{{ nodeData.memory_tip }}</p>
          </div>

          <div class="section-block" v-if="hasLinkInfo">
             <h4 class="sub-title">快速索引</h4>
             <div class="tags-wrapper">
                <span v-for="w in validList(nodeData.related)" :key="w" class="link-tag related">{{ w }}</span>
                <span v-for="w in validList(nodeData.synonyms)" :key="'syn'+w" class="link-tag synonym">{{ w }}</span>
             </div>
           </div>
        </div>

        <div v-if="currentTab === 'graph'" class="tab-pane fade-in" style="height: 100%;">
           <div class="graph-wrapper">
             <RelationGraph 
               :centerWord="nodeData.label" 
               @node-click="handleInnerGraphClick" 
             />
           </div>
           <p class="hint-text">点击节点可跳转</p>
        </div>

      </div>

      <div class="footer-actions">
        <button class="action-btn mark" @click="$emit('mark-learned', nodeData)">
          <span>✅ 我学会了</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { marked } from 'marked';
import RelationGraph from './RelationGraph.vue';

const props = defineProps({ nodeData: Object });
const emit = defineEmits(['mark-learned', 'explore-node']);

// 状态：默认选中 'meaning'
const currentTab = ref('meaning');
const aiContent = ref('');
const isGenerating = ref(false);

// 配置 (API Key)
const API_URL = 'https://api.deepseek.com/chat/completions';
const API_KEY = 'sk-65f97e20290840eaa083456e5fcc80e5'; 

// --- 计算属性 ---

const hasLinkInfo = computed(() => {
  if(!props.nodeData) return false;
  const related = validList(props.nodeData.related);
  const synonyms = validList(props.nodeData.synonyms);
  return related.length > 0 || synonyms.length > 0;
});

const renderedAiContent = computed(() => marked.parse(aiContent.value || ''));

// --- 监听器 ---
// 监听 nodeData 变化时，切回第一个 tab 并重新生成 AI 内容
watch(() => props.nodeData, (newVal) => {
    if (newVal) {
        currentTab.value = 'meaning';
        aiContent.value = ''; 
        generateAIExplanation(newVal);
    }
});

// --- 🔥🔥 缺失的工具函数 (补全在这里) 🔥🔥 ---

// 1. 高亮单词函数
function highlightWord(sentence, word) {
  if (!sentence || !word) return sentence;
  const regex = new RegExp(`(${word}\\w*)`, 'gi');
  return sentence.replace(regex, '<span class="highlight-word">$1</span>');
}

// 2. 列表清洗函数
function validList(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (typeof data === 'string' && data.trim() !== '') {
    return data.split(/,|，/).map(s => s.trim()).filter(s => s);
  }
  return [];
}

// 3. 处理图谱点击跳转
function handleInnerGraphClick(node) {
  const nextNode = { 
    label: node.label, 
    chinese: node.data?.chinese || '加载中...',
    phonetic: node.data?.phonetic || '',
    pos: node.data?.pos || ''
  }; 
  emit('explore-node', nextNode);
}

// 4. 播放音频
function playAudio() {
  if (!props.nodeData?.label) return;
  const u = new SpeechSynthesisUtterance(props.nodeData.label);
  u.lang = 'en-US';
  window.speechSynthesis.speak(u);
}

// 5. AI 请求函数
async function generateAIExplanation(data) {
  if (isGenerating.value) return;
  isGenerating.value = true;
  
  const prompt = `
我是小学生，请用形象的语气教我单词 "${data.label}"。
严格要求：
1. **严禁问候语或开场白**，直接从内容开始。
2. **意义** 🌟：用一句话说出最常用意思。
3. **小故事** 🔗：编一个小故事或顺口溜。
`;

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          {role: "system", content: "你是一个小学英语私教。"}, 
          {role: "user", content: prompt}
        ],
        temperature: 0.7,
        stream: false 
      })
    });
    
    const result = await res.json();
    aiContent.value = result.choices[0].message.content;
    
  } catch (e) {
    aiContent.value = "AI 正在休息，请稍后再试 😴";
  } finally {
    isGenerating.value = false;
  }
}
</script>

<style scoped>
.knowledge-card-container { height: 100%; display: flex; flex-direction: column; background: white; }
.empty-state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #b2bec3; }
.empty-img { font-size: 48px; margin-bottom: 10px; }

.content-wrapper { display: flex; flex-direction: column; height: 100%; }

/* 头部 */
.card-header { padding: 20px; border-bottom: 1px solid #f1f2f6; display: flex; justify-content: space-between; align-items: flex-start; }
.word-main h2 { font-size: 28px; margin: 0 0 8px 0; color: #2d3436; letter-spacing: -0.5px; }
.badges { display: flex; gap: 8px; }
.phonetic { font-family: 'Menlo', monospace; color: #636e72; background: #f1f2f6; padding: 2px 8px; border-radius: 4px; font-size: 13px; }
.pos-tag { background: #e0f7fa; color: #0097a7; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
.play-btn { width: 40px; height: 40px; border-radius: 50%; border: 1px solid #eee; background: white; cursor: pointer; transition: 0.2s; font-size: 18px;}
.play-btn:hover { background: #f0f0f0; transform: scale(1.1); }

/* Tabs */
.tabs-header { display: flex; border-bottom: 1px solid #f1f2f6; padding: 0 20px; gap: 20px; }
.tab-item { 
  padding: 12px 0; font-size: 14px; font-weight: 600; color: #b2bec3; 
  cursor: pointer; position: relative; transition: 0.2s; 
}
.tab-item.active { color: #6c5ce7; }
.tab-item.active::after { 
  content: ''; position: absolute; bottom: -1px; left: 0; width: 100%; height: 2px; 
  background: #6c5ce7; border-radius: 2px; 
}

/* 内容区 */
.tab-content { flex: 1; overflow-y: auto; padding: 20px; background: #fff; }
.section-block { margin-bottom: 24px; }
.cn-meaning { font-size: 18px; font-weight: 700; color: #2d3436; margin-bottom: 6px; }
.en-meaning { color: #636e72; font-style: italic; font-size: 14px; line-height: 1.5; }
.illustration-placeholder { 
  background: #f8f9fa; height: 100px; border-radius: 8px; 
  display: flex; align-items: center; justify-content: center; 
  color: #b2bec3; font-size: 13px; margin-bottom: 15px; border: 1px dashed #dfe6e9;
}

.sub-title { font-size: 12px; color: #b2bec3; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; }
.example-box { border-left: 3px solid #6c5ce7; padding-left: 12px; }
.ex-en { font-size: 15px; color: #2d3436; margin: 0 0 5px 0; line-height: 1.6; }
.ex-cn { font-size: 13px; color: #b2bec3; }
:deep(.highlight-word) { color: #d84315; font-weight: bold; }

.ai-box { background: #f9f9f9; padding: 15px; border-radius: 12px; }
.ai-title { font-size: 12px; font-weight: bold; color: #6c5ce7; margin-bottom: 8px; }
.ai-text { font-size: 13px; line-height: 1.6; color: #4a4a4a; }

/* Grid for Usage */
.info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; }
.info-item { background: #fdfdfd; border: 1px solid #f1f2f6; padding: 10px; border-radius: 8px; }
.info-item .label { display: block; font-size: 11px; color: #b2bec3; margin-bottom: 4px; }
.info-item .val { font-size: 14px; font-weight: 600; color: #2d3436; }
.info-item .val.tag { color: #00cec9; }

.graph-wrapper { height: 260px; border: 1px solid #f1f2f6; border-radius: 12px; overflow: hidden; }
.hint-text { text-align: center; color: #b2bec3; font-size: 12px; margin-top: 8px; }

/* Tags */
.tags-wrapper { display: flex; flex-wrap: wrap; gap: 8px; }
.link-tag { font-size: 12px; padding: 4px 10px; border-radius: 20px; background: #f1f2f6; color: #636e72; }
.link-tag.synonym { background: #e8f5e9; color: #2e7d32; }

/* 底部 */
.footer-actions { padding: 15px 20px; border-top: 1px solid #f1f2f6; }
.action-btn { width: 100%; padding: 12px; border: none; border-radius: 12px; font-weight: 600; cursor: pointer; transition: 0.2s; }
.action-btn.mark { background: #00cec9; color: white; box-shadow: 0 4px 10px rgba(0, 206, 201, 0.3); }
.action-btn.mark:hover { background: #01b8b4; transform: translateY(-2px); }

/* 动画 */
.fade-in { animation: fadeIn 0.3s ease; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
</style>