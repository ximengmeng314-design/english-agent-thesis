<template>
  <div class="admin-container">
    <el-card shadow="never" class="admin-header">
      <div class="flex-between">
        <h2>🎓 教学管理后台</h2>
        <el-button type="primary" @click="fetchStudents">刷新数据</el-button>
      </div>
    </el-card>

    <div class="content-wrapper">
      <el-row :gutter="20" style="margin-bottom: 20px;">
        <el-col :span="6">
          <el-statistic title="注册学生总数" :value="studentList.length" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="今日活跃" :value="4" />
        </el-col>
        <el-col :span="6">
          <el-statistic title="累计对话" :value="1280" />
        </el-col>
      </el-row>

      <el-card shadow="hover">
        <template #header>
          <div class="card-header">📑 学生学习情况监控表</div>
        </template>
        
        <el-table :data="studentList" style="width: 100%" stripe>
          <el-table-column prop="id" label="ID" width="60" />
          
          <el-table-column label="学生信息" width="180">
            <template #default="scope">
              <div style="display: flex; align-items: center">
                <span style="font-size: 20px; margin-right: 10px">{{ scope.row.avatar }}</span>
                <span style="font-weight: bold">{{ scope.row.nickname }}</span>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="username" label="账号" width="120" />
          
          <el-table-column label="学习进度" width="200">
             <template #default="scope">
               <el-progress 
                 :percentage="Math.min((scope.row.learned_count / 24) * 100, 100)" 
                 :status="scope.row.learned_count > 10 ? 'success' : ''"
               />
               <span style="font-size: 12px; color: #999">已学 {{ scope.row.learned_count }} / 24 词</span>
             </template>
          </el-table-column>

          <el-table-column prop="chat_count" label="对话次数" sortable />

          <el-table-column label="状态">
            <template #default>
              <el-tag type="success" size="small">在线</el-tag>
            </template>
          </el-table-column>

          <el-table-column label="操作">
            <template #default>
              <el-button link type="primary" size="small">查看详情</el-button>
              <el-button link type="danger" size="small">提醒打卡</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage } from 'element-plus'; // 引入消息提示

const studentList = ref([]);

const fetchStudents = async () => {
  try {
    const res = await fetch('http://localhost:3000/api/admin/all_students');
    const data = await res.json();
    studentList.value = data;
    ElMessage.success('数据已更新');
  } catch (e) {
    ElMessage.error('获取失败');
  }
};

onMounted(() => {
  fetchStudents();
});
</script>

<style scoped>
.admin-container { background: #f6f8fa; min-height: calc(100vh - 60px); }
.admin-header { margin-bottom: 20px; border-radius: 0; border: none; border-bottom: 1px solid #eee; }
.content-wrapper { padding: 20px; max-width: 1200px; margin: 0 auto; }
.flex-between { display: flex; justify-content: space-between; align-items: center; }
.card-header { font-weight: bold; border-left: 4px solid #409EFF; padding-left: 10px; }
</style>