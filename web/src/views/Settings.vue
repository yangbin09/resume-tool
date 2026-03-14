<template>
  <div class="settings">
    <div class="page-header">
      <h1 class="page-title">⚙️ 设置</h1>
    </div>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div>🔑 API 配置</div>
          </template>
          
          <el-form label-width="100px">
            <el-form-item label="AI 提供商">
              <el-input :value="config.ai?.provider" disabled />
            </el-form-item>
            <el-form-item label="模型">
              <el-input :value="config.ai?.model" disabled />
            </el-form-item>
            <el-form-item label="API Key">
              <el-input 
                v-model="apiKey" 
                type="password" 
                placeholder="请输入 DeepSeek API Key"
                show-password
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveApiKey">保存</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      
      <el-col :span="12">
        <el-card>
          <template #header>
            <div>🖥️ 服务器配置</div>
          </template>
          
          <el-form label-width="100px">
            <el-form-item label="端口">
              <el-input :value="config.server?.port" disabled />
            </el-form-item>
            <el-form-item label="地址">
              <el-input :value="config.server?.host" disabled />
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-top: 20px">
      <template #header>
        <div>ℹ️ 关于</div>
      </template>
      <div>
        <p><strong>Resume Tool v2.0</strong></p>
        <p>简历优化与诊断工具</p>
        <p style="margin-top: 10px; color: #909399;">
          基于策略模式、工厂模式、观察者模式设计<br>
          支持多种模板、本地 SQLite 存储
        </p>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const config = ref({})
const apiKey = ref('')

const loadConfig = async () => {
  try {
    const { data } = await axios.get('/api/config')
    config.value = data
  } catch (e) {
    console.error('加载配置失败:', e)
  }
}

const saveApiKey = async () => {
  try {
    await axios.post('/api/config', {
      ai: { apiKey: apiKey.value }
    })
    ElMessage.success('保存成功')
  } catch (e) {
    ElMessage.error('保存失败')
  }
}

onMounted(loadConfig)
</script>

<style scoped>
</style>
