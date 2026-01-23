<template>
  <div class="profile-container">
    <el-row :gutter="20">
      <el-col :span="8">
        <el-card class="box-card user-card" shadow="hover">
          <div class="avatar-area">
            <div class="avatar-circle">{{ user.avatar }}</div>
            <h2>{{ user.nickname }}</h2>
            <el-tag type="success" effect="dark" round>Lv.3 英语小达人</el-tag>
          </div>
          <div class="stats-list">
            <div class="stat-item">
              <div class="num">24</div>
              <div class="label">总词汇</div>
            </div>
            <div class="stat-item">
              <div class="num">12</div>
              <div class="label">已掌握</div>
            </div>
            <div class="stat-item">
              <div class="num">5天</div>
              <div class="label">坚持打卡</div>
            </div>
          </div>
        </el-card>
        
        <el-card class="box-card" shadow="hover" style="margin-top: 20px;">
          <template #header>
            <div class="card-header">
              <span>🏅 我的勋章</span>
            </div>
          </template>
          <div class="badges">
            <el-tooltip content="学会了5个单词" placement="top">
              <div class="badge">👶 初出茅庐</div>
            </el-tooltip>
            <el-tooltip content="深夜也在学习" placement="top">
              <div class="badge highlight">🌙 守夜人</div>
            </el-tooltip>
            <div class="badge gray">🔒 词汇大师</div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="16">
        <el-card class="box-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span>📊 学习能力画像</span>
              <el-button text bg size="small">生成报告</el-button>
            </div>
          </template>
          
          <div class="chart-box">
             <div ref="radarChart" style="width: 100%; height: 400px;"></div>
             
             <div class="analysis-text">
               <h4>📝 AI 学习诊断：</h4>
               <p>你的<strong>词汇量</strong>表现优秀，超过了 85% 的同学！但是<strong>活跃度</strong>稍低，建议多和 Bot 聊聊天，练习口语造句哦。</p>
             </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import * as echarts from 'echarts';

const user = ref({ nickname: '同学', avatar: '😎' });
const radarChart = ref(null);

onMounted(async () => {
  // 1. 加载用户信息
  const saved = localStorage.getItem('currentUser');
  if (saved) user.value = JSON.parse(saved);

  // 2. 初始化雷达图
  initRadar();
});

const initRadar = async () => {
  // 模拟从后端拿数据
  const res = await fetch('http://localhost:3000/api/user/radar');
  const data = await res.json();

  const myChart = echarts.init(radarChart.value);
  const option = {
    radar: {
      indicator: [
        { name: '词汇量 (Vocab)', max: 100 },
        { name: '活跃度 (Active)', max: 100 },
        { name: '准确率 (Accuracy)', max: 100 },
        { name: '勤奋度 (Diligence)', max: 100 },
        { name: '互动值 (Interact)', max: 100 }
      ],
      shape: 'circle',
      splitArea: {
        areaStyle: {
          color: ['#f8f9fa', '#fff'],
          shadowColor: 'rgba(0, 0, 0, 0.1)',
          shadowBlur: 10
        }
      }
    },
    series: [{
      name: '能力画像',
      type: 'radar',
      data: [{
        value: [data.vocabulary, data.activity, data.accuracy, data.diligence, data.interaction],
        name: '我的能力',
        areaStyle: { color: 'rgba(64, 158, 255, 0.4)' }, // 漂亮的蓝色半透明
        lineStyle: { color: '#409EFF' },
        itemStyle: { color: '#409EFF' }
      }]
    }]
  };
  myChart.setOption(option);
  
  // 自适应
  window.addEventListener('resize', () => myChart.resize());
};
</script>

<style scoped>
.profile-container { padding: 20px; background: #f0f2f5; min-height: calc(100vh - 60px); }
.user-card { text-align: center; }
.avatar-circle { width: 80px; height: 80px; background: #ecf5ff; border-radius: 50%; font-size: 40px; line-height: 80px; margin: 0 auto 10px; border: 2px solid #b3d8ff; }
.stats-list { display: flex; justify-content: space-around; margin-top: 25px; border-top: 1px solid #ebeef5; padding-top: 15px; }
.stat-item .num { font-size: 20px; font-weight: bold; color: #303133; }
.stat-item .label { font-size: 12px; color: #909399; }

.badges { display: flex; gap: 10px; flex-wrap: wrap; }
.badge { padding: 8px 12px; border-radius: 20px; background: #f4f4f5; color: #909399; font-size: 13px; cursor: default; border: 1px solid #e9e9eb; }
.badge.highlight { background: #fdf6ec; color: #e6a23c; border-color: #faecd8; }
.badge.gray { filter: grayscale(100%); opacity: 0.5; }

.analysis-text { margin-top: 20px; background: #f0f9eb; padding: 15px; border-radius: 8px; color: #67c23a; font-size: 14px; line-height: 1.6; }
</style>