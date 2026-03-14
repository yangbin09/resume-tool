<template>
  <div class="dashboard">
    <div class="page-header">
      <h1 class="page-title">📊 概览</h1>
    </div>

    <el-row :gutter="20">
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-value">{{ stats.total || 0 }}</div>
            <div class="stat-label">总简历数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-value">{{ stats.optimize || 0 }}</div>
            <div class="stat-label">优化次数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-value">{{ stats.diagnose || 0 }}</div>
            <div class="stat-label">诊断次数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="quick-actions">
            <el-button type="primary" @click="$router.push('/editor')">新建简历</el-button>
            <el-button @click="$router.push('/templates')">查看模板</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-top: 20px">
      <template #header>
        <div>📈 最近7天趋势</div>
      </template>
      <div class="chart-placeholder">
        <el-empty v-if="!stats.recent?.length" description="暂无数据" />
        <div v-else class="chart-bars">
          <div 
            v-for="day in stats.recent" 
            :key="day.date" 
            class="bar-item"
          >
            <div class="bar" :style="{ height: (day.count * 20) + 'px' }"></div>
            <div class="bar-label">{{ day.date.slice(5) }}</div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'

const stats = ref({})

const loadStats = async () => {
  try {
    const { data } = await axios.get('/api/stats')
    stats.value = data
  } catch (e) {
    console.error('加载统计失败:', e)
  }
}

onMounted(loadStats)
</script>

<style scoped>
.stat-card {
  text-align: center;
  padding: 10px;
}

.stat-value {
  font-size: 36px;
  font-weight: bold;
  color: #409eff;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 8px;
}

.quick-actions {
  text-align: center;
  padding: 10px;
}

.quick-actions .el-button {
  margin: 5px;
}

.chart-placeholder {
  height: 200px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.chart-bars {
  display: flex;
  gap: 15px;
  align-items: flex-end;
  height: 150px;
}

.bar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.bar {
  width: 30px;
  background: #409eff;
  border-radius: 4px 4px 0 0;
  min-height: 10px;
}

.bar-label {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}
</style>
