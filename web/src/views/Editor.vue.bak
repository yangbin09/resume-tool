<template>
  <div class="editor">
    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? '编辑简历' : '新建简历' }}</h1>
    </div>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div>📝 简历内容</div>
          </template>
          
          <el-form label-width="80px">
            <el-form-item label="模板">
              <el-select v-model="form.templateId" placeholder="选择模板">
                <el-option 
                  v-for="t in templates" 
                  :key="t.id" 
                  :label="t.name" 
                  :value="t.id" 
                />
              </el-select>
            </el-form-item>
            
            <el-form-item label="行业">
              <el-select v-model="form.industry" placeholder="选择行业">
                <el-option 
                  v-for="ind in industries" 
                  :key="ind.id" 
                  :label="ind.name" 
                  :value="ind.id" 
                />
              </el-select>
            </el-form-item>
            
            <el-form-item label="上传文件">
              <el-upload
                :auto-upload="false"
                :on-change="handleFileChange"
                accept=".txt,.md,.pdf,.docx"
              >
                <el-button>选择文件</el-button>
                <template #tip>
                  <div class="upload-tip">支持 txt, md, pdf, docx</div>
                </template>
              </el-upload>
            </el-form-item>
            
            <el-form-item label="简历内容">
              <el-input
                v-model="form.content"
                type="textarea"
                :rows="15"
                placeholder="粘贴简历内容..."
              />
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="handleOptimize" :loading="loading">
                🚀 AI 优化
              </el-button>
              <el-button @click="handleDiagnose" :loading="loading">
                🔍 简历诊断
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      
      <el-col :span="12">
        <el-card>
          <template #header>
            <div>👁️ 预览</div>
          </template>
          
          <div v-if="result" class="preview-content">
            <h3>{{ result.basic?.name || '简历' }}</h3>
            <p><strong>职位：</strong>{{ result.basic?.title }}</p>
            <p><strong>个人优势：</strong></p>
            <p>{{ result.summary }}</p>
            
            <h4>工作经历</h4>
            <div v-for="(work, i) in result.work" :key="i" class="preview-section">
              <p><strong>{{ work.company }}</strong> - {{ work.position }}</p>
              <p class="period">{{ work.period }}</p>
              <ul>
                <li v-for="(h, j) in work.highlights" :key="j">{{ h }}</li>
              </ul>
            </div>
            
            <el-button type="success" @click="handleDownloadPDF" style="margin-top: 20px">
              📥 下载 PDF
            </el-button>
          </div>
          
          <el-empty v-else description="优化后将显示预览" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'

const route = useRoute()
const isEdit = computed(() => !!route.params.id)

const form = ref({
  templateId: 3,
  industry: 'IT',
  content: ''
})

const templates = ref([])
const industries = ref([])
const result = ref(null)
const loading = ref(false)
const resumeId = ref(null)

const loadData = async () => {
  try {
    const [tplRes, indRes] = await Promise.all([
      axios.get('/api/templates'),
      axios.get('/api/industries')
    ])
    templates.value = tplRes.data
    industries.value = indRes.data
  } catch (e) {
    console.error('加载数据失败:', e)
  }
}

const handleFileChange = async (file) => {
  const formData = new FormData()
  formData.append('file', file.raw)
  
  try {
    const { data } = await axios.post('/api/upload', formData)
    form.value.content = data.content
    ElMessage.success('文件上传成功')
  } catch (e) {
    ElMessage.error('文件上传失败: ' + e.response?.data?.error)
  }
}

const handleOptimize = async () => {
  if (!form.value.content || form.value.content.length < 20) {
    ElMessage.warning('请输入至少20字的简历内容')
    return
  }
  
  loading.value = true
  try {
    const { data } = await axios.post('/api/resume/optimize', {
      content: form.value.content,
      templateId: form.value.templateId,
      industry: form.value.industry
    })
    result.value = data.data
    resumeId.value = data.resumeId
    ElMessage.success('优化完成！')
  } catch (e) {
    ElMessage.error('优化失败: ' + e.response?.data?.error)
  } finally {
    loading.value = false
  }
}

const handleDiagnose = async () => {
  if (!form.value.content || form.value.content.length < 20) {
    ElMessage.warning('请输入至少20字的简历内容')
    return
  }
  
  loading.value = true
  try {
    const { data } = await axios.post('/api/resume/diagnose', {
      content: form.value.content,
      industry: form.value.industry
    })
    result.value = data.data
    ElMessage.success('诊断完成！')
  } catch (e) {
    ElMessage.error('诊断失败: ' + e.response?.data?.error)
  } finally {
    loading.value = false
  }
}

const handleDownloadPDF = async () => {
  if (!resumeId.value) {
    ElMessage.warning('请先优化简历')
    return
  }
  
  try {
    const response = await axios.post(`/api/resume/${resumeId.value}/pdf`, {}, {
      responseType: 'blob'
    })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.download = 'resume.pdf'
    link.click()
    ElMessage.success('下载成功')
  } catch (e) {
    ElMessage.error('下载失败')
  }
}

onMounted(loadData)
</script>

<style scoped>
.upload-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}

.preview-content {
  max-height: 600px;
  overflow-y: auto;
}

.preview-content h3 {
  margin-bottom: 10px;
}

.preview-section {
  margin-bottom: 15px;
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
}

.period {
  color: #909399;
  font-size: 12px;
}
</style>
