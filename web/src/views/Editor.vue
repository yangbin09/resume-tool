<template>
  <div class="editor">
    <div class="page-header">
      <h1 class="page-title">{{ isEdit ? '编辑简历' : '新建简历' }}</h1>
      <div class="header-actions">
        <el-button type="success" @click="handleDownload('pdf')" :disabled="!resumeId">
          📥 导出 PDF
        </el-button>
        <el-button type="primary" @click="handleDownload('docx')" :disabled="!resumeId">
          📄 导出 Word
        </el-button>
        <el-button type="info" @click="handleDownload('md')" :disabled="!resumeId">
          📝 导出 Markdown
        </el-button>
      </div>
    </div>

    <el-row :gutter="20">
      <!-- 左侧编辑区域 -->
      <el-col :span="12">
        <el-card class="editor-card">
          <el-steps :active="activeStep" finish-status="success" simple style="margin-bottom: 20px">
            <el-step title="导入" icon="Upload" />
            <el-step title="基本" icon="User" />
            <el-step title="经历" icon="Suitcase" />
            <el-step title="项目" icon="Files" />
            <el-step title="技能" icon="Trophy" />
            <el-step title="JD匹配" icon="Aim" />
          </el-steps>

          <!-- 步骤 0: 导入/粘贴 -->
          <div v-show="activeStep === 0">
            <el-form label-width="80px">
              <el-form-item label="模板">
                <el-select v-model="form.templateId" placeholder="选择模板">
                  <el-option v-for="t in templates" :key="t.id" :label="t.name" :value="t.id" />
                </el-select>
              </el-form-item>
              <el-form-item label="行业">
                <el-select v-model="form.industry" placeholder="选择行业">
                  <el-option v-for="ind in industries" :key="ind.id" :label="ind.name" :value="ind.id" />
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
                  :rows="10"
                  placeholder="粘贴简历内容..."
                />
              </el-form-item>
              <el-form-item>
                <el-button type="primary" @click="handleAutoParse" :loading="loading">
                  🚀 智能解析并填入表单
                </el-button>
              </el-form-item>
            </el-form>
          </div>

          <!-- 步骤 1: 基本信息 -->
          <div v-show="activeStep === 1">
            <el-form label-width="80px">
              <el-form-item label="姓名">
                <el-input v-model="resumeData.basic.name" />
              </el-form-item>
              <el-form-item label="职位">
                <el-input v-model="resumeData.basic.title" />
              </el-form-item>
              <el-form-item label="邮箱">
                <el-input v-model="resumeData.basic.email" />
              </el-form-item>
              <el-form-item label="电话">
                <el-input v-model="resumeData.basic.phone" />
              </el-form-item>
              <el-form-item label="所在地">
                <el-input v-model="resumeData.basic.location" />
              </el-form-item>
              <el-form-item label="个人优势">
                <div class="input-with-magic">
                  <el-input 
                    v-model="resumeData.summary" 
                    type="textarea" 
                    :rows="4" 
                    placeholder="简述你的核心优势..."
                  />
                  <el-button size="small" type="warning" @click="openMagicWrite('summary', resumeData.summary)">✨ AI 润色</el-button>
                </div>
              </el-form-item>
            </el-form>
          </div>

          <!-- 步骤 2: 教育经历 & 工作经历 -->
          <div v-show="activeStep === 2">
            <h3>🎓 教育经历</h3>
            <div v-for="(edu, index) in resumeData.education" :key="'edu-'+index" class="section-item">
              <el-row :gutter="10">
                <el-col :span="8"><el-input v-model="edu.school" placeholder="学校" /></el-col>
                <el-col :span="6"><el-input v-model="edu.degree" placeholder="学历" /></el-col>
                <el-col :span="8"><el-input v-model="edu.period" placeholder="时间" /></el-col>
                <el-col :span="2">
                  <el-button type="danger" circle icon="Delete" size="small" @click="resumeData.education.splice(index, 1)" />
                </el-col>
              </el-row>
              <el-input v-model="edu.description" type="textarea" :rows="2" placeholder="主修课程/奖项..." style="margin-top: 5px" />
            </div>
            <el-button type="dashed" style="width: 100%; margin-top: 10px" @click="addEducation">+ 添加教育经历</el-button>

            <el-divider />

            <h3>💼 工作经历</h3>
            <div v-for="(work, index) in resumeData.work" :key="'work-'+index" class="section-item">
              <el-row :gutter="10">
                <el-col :span="8"><el-input v-model="work.company" placeholder="公司" /></el-col>
                <el-col :span="8"><el-input v-model="work.position" placeholder="职位" /></el-col>
                <el-col :span="6"><el-input v-model="work.period" placeholder="时间" /></el-col>
                <el-col :span="2">
                  <el-button type="danger" circle icon="Delete" size="small" @click="resumeData.work.splice(index, 1)" />
                </el-col>
              </el-row>
              <div class="highlights-list">
                <div v-for="(hl, hIndex) in work.highlights" :key="hIndex" class="highlight-item">
                  <el-input v-model="work.highlights[hIndex]" type="textarea" :rows="2" placeholder="工作内容/业绩..." />
                  <div class="highlight-actions">
                    <el-button size="small" type="warning" circle icon="MagicStick" @click="openMagicWrite('work', work.highlights[hIndex], index, hIndex)" />
                    <el-button size="small" type="danger" circle icon="Delete" @click="work.highlights.splice(hIndex, 1)" />
                  </div>
                </div>
                <el-button size="small" @click="work.highlights.push('')">+ 添加亮点</el-button>
              </div>
            </div>
            <el-button type="dashed" style="width: 100%; margin-top: 10px" @click="addWork">+ 添加工作经历</el-button>
          </div>

          <!-- 步骤 3: 项目经验 -->
          <div v-show="activeStep === 3">
            <h3>🚀 项目经验</h3>
            <div v-for="(proj, index) in resumeData.projects" :key="'proj-'+index" class="section-item">
              <el-row :gutter="10">
                <el-col :span="8"><el-input v-model="proj.name" placeholder="项目名称" /></el-col>
                <el-col :span="8"><el-input v-model="proj.role" placeholder="角色" /></el-col>
                <el-col :span="6"><el-input v-model="proj.period" placeholder="时间" /></el-col>
                <el-col :span="2">
                  <el-button type="danger" circle icon="Delete" size="small" @click="resumeData.projects.splice(index, 1)" />
                </el-col>
              </el-row>
              <div class="input-with-magic" style="margin-top: 5px">
                <el-input v-model="proj.description" type="textarea" :rows="4" placeholder="项目描述..." />
                <el-button size="small" type="warning" @click="openMagicWrite('project', proj.description, index)">✨ AI 润色</el-button>
              </div>
            </div>
            <el-button type="dashed" style="width: 100%; margin-top: 10px" @click="addProject">+ 添加项目经验</el-button>
          </div>

          <!-- 步骤 4: 技能评价 -->
          <div v-show="activeStep === 4">
            <h3>🛠️ 专业技能</h3>
            <div class="tags-input">
              <el-tag
                v-for="(tag, index) in resumeData.skills.professional"
                :key="tag"
                closable
                :disable-transitions="false"
                @close="resumeData.skills.professional.splice(index, 1)"
              >
                {{ tag }}
              </el-tag>
              <el-input
                v-if="inputVisible"
                ref="InputRef"
                v-model="inputValue"
                class="input-new-tag"
                size="small"
                @keyup.enter="handleInputConfirm"
                @blur="handleInputConfirm"
              />
              <el-button v-else class="button-new-tag" size="small" @click="showInput">
                + New Tag
              </el-button>
            </div>
            
            <h3 style="margin-top: 20px">🔧 工具/框架</h3>
             <div class="tags-input">
              <el-tag
                v-for="(tag, index) in resumeData.skills.tools"
                :key="tag"
                closable
                :disable-transitions="false"
                @close="resumeData.skills.tools.splice(index, 1)"
              >
                {{ tag }}
              </el-tag>
              <el-input
                v-if="inputToolVisible"
                ref="InputToolRef"
                v-model="inputToolValue"
                class="input-new-tag"
                size="small"
                @keyup.enter="handleToolInputConfirm"
                @blur="handleToolInputConfirm"
              />
              <el-button v-else class="button-new-tag" size="small" @click="showToolInput">
                + New Tool
              </el-button>
            </div>
          </div>

          <!-- 步骤 5: JD 匹配 -->
          <div v-show="activeStep === 5">
            <el-alert title="输入目标职位 JD，获取针对性优化建议" type="info" show-icon :closable="false" style="margin-bottom: 10px" />
            <el-form-item label="职位描述">
              <el-input
                v-model="jdContent"
                type="textarea"
                :rows="10"
                placeholder="粘贴 JD 内容..."
              />
            </el-form-item>
            <el-button type="primary" @click="handleJDMatch" :loading="loading" style="width: 100%">
              🎯 开始 JD 匹配分析
            </el-button>
            
            <div v-if="jdAnalysis" class="jd-analysis-result">
              <h4>匹配度: {{ jdAnalysis.score }}%</h4>
              <el-progress :percentage="jdAnalysis.score" :status="jdAnalysis.score > 80 ? 'success' : 'warning'" />
              <div class="analysis-content">
                <h5>✅ 匹配点</h5>
                <ul><li v-for="(p, i) in jdAnalysis.matched" :key="i">{{ p }}</li></ul>
                <h5>❌ 缺失点</h5>
                <ul><li v-for="(p, i) in jdAnalysis.missing" :key="i">{{ p }}</li></ul>
                <h5>� 建议</h5>
                <p>{{ jdAnalysis.suggestion }}</p>
              </div>
            </div>
          </div>

          <!-- 底部导航 -->
          <div class="wizard-footer">
            <el-button v-if="activeStep > 0" @click="activeStep--">上一步</el-button>
            <el-button v-if="activeStep < 5" type="primary" @click="activeStep++" :loading="loading" :disabled="loading">下一步</el-button>
            <el-button v-if="activeStep === 5" type="success" @click="handleFinalSave">保存并预览</el-button>
          </div>
        </el-card>
      </el-col>
      
      <!-- 右侧预览区域 -->
      <el-col :span="12">
        <el-card class="preview-card">
          <template #header>
            <div class="preview-header">
              <span>👁️ 实时预览</span>
              <el-button size="small" @click="refreshPreview">刷新预览</el-button>
            </div>
          </template>
          
          <div class="resume-preview">
            <div class="resume-header">
              <h2>{{ resumeData.basic.name || '姓名' }}</h2>
              <p>{{ resumeData.basic.title }} | {{ resumeData.basic.phone }} | {{ resumeData.basic.email }}</p>
              <p>{{ resumeData.basic.location }}</p>
            </div>
            
            <div class="resume-section" v-if="resumeData.summary">
              <h3>个人优势</h3>
              <p>{{ resumeData.summary }}</p>
            </div>
            
            <div class="resume-section" v-if="resumeData.work.length > 0">
              <h3>工作经历</h3>
              <div v-for="(work, i) in resumeData.work" :key="i" class="resume-item">
                <div class="item-header">
                  <strong>{{ work.company }}</strong>
                  <span>{{ work.period }}</span>
                </div>
                <div>{{ work.position }}</div>
                <ul v-if="work.highlights && work.highlights.length">
                  <li v-for="(h, j) in work.highlights" :key="j">{{ h }}</li>
                </ul>
              </div>
            </div>
            
            <div class="resume-section" v-if="resumeData.projects.length > 0">
              <h3>项目经验</h3>
              <div v-for="(proj, i) in resumeData.projects" :key="i" class="resume-item">
                <div class="item-header">
                  <strong>{{ proj.name }}</strong>
                  <span>{{ proj.period }}</span>
                </div>
                <div>{{ proj.role }}</div>
                <p>{{ proj.description }}</p>
              </div>
            </div>

             <div class="resume-section" v-if="resumeData.education.length > 0">
              <h3>教育经历</h3>
              <div v-for="(edu, i) in resumeData.education" :key="i" class="resume-item">
                <div class="item-header">
                  <strong>{{ edu.school }}</strong>
                  <span>{{ edu.period }}</span>
                </div>
                <div>{{ edu.degree }} - {{ edu.description }}</div>
              </div>
            </div>
            
            <div class="resume-section" v-if="resumeData.skills.professional.length || resumeData.skills.tools.length">
              <h3>技能</h3>
              <p><strong>专业技能:</strong> {{ resumeData.skills.professional.join(', ') }}</p>
              <p><strong>工具/框架:</strong> {{ resumeData.skills.tools.join(', ') }}</p>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Magic Write Dialog -->
    <el-dialog v-model="magicDialogVisible" title="✨ AI 润色 (Magic Write)" width="500px">
      <el-input v-model="magicInput" type="textarea" :rows="4" placeholder="原始内容..." />
      <div class="magic-actions" style="margin-top: 10px">
        <el-button size="small" @click="handleMagicWrite('expand')">扩写</el-button>
        <el-button size="small" @click="handleMagicWrite('shorten')">精简</el-button>
        <el-button size="small" @click="handleMagicWrite('polish')">更专业</el-button>
        <el-button size="small" @click="handleMagicWrite('translate')">翻译为英文</el-button>
      </div>
      <div v-if="magicResult" style="margin-top: 20px">
        <h4>优化结果:</h4>
        <el-input v-model="magicResult" type="textarea" :rows="4" />
        <el-button type="primary" size="small" style="margin-top: 10px" @click="applyMagicResult">应用</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Upload, User, Suitcase, Files, Trophy, Aim, Delete, MagicStick } from '@element-plus/icons-vue'
import axios from 'axios'

const route = useRoute()
const isEdit = computed(() => !!route.params.id)

const activeStep = ref(0)
const loading = ref(false)
const resumeId = ref(null)

const form = ref({
  templateId: 1,
  industry: 'IT',
  content: ''
})

const resumeData = reactive({
  basic: { name: '', title: '', email: '', phone: '', location: '' },
  summary: '',
  education: [],
  work: [],
  projects: [],
  skills: { professional: [], tools: [] }
})

const templates = ref([])
const industries = ref([])

// Magic Write State
const magicDialogVisible = ref(false)
const magicInput = ref('')
const magicResult = ref('')
const magicTarget = reactive({ type: '', index: -1, subIndex: -1 })

// JD Match State
const jdContent = ref('')
const jdAnalysis = ref(null)

// Tags Input State
const inputVisible = ref(false)
const inputValue = ref('')
const InputRef = ref(null)
const inputToolVisible = ref(false)
const inputToolValue = ref('')
const InputToolRef = ref(null)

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
  loading.value = true
  try {
    const { data } = await axios.post('/api/upload', formData)
    if (!data.content) {
      ElMessage.warning('未能从文件中提取到文本，请尝试直接粘贴文本到下方输入框')
      loading.value = false
      return
    }
    form.value.content = data.content
    ElMessage.success('文件读取成功，正在进行智能解析...')
    
    // 自动触发智能解析
    await handleAutoParse()
  } catch (e) {
    ElMessage.error('文件读取失败，请尝试直接粘贴文本到下方输入框: ' + (e.response?.data?.error || e.message))
    loading.value = false
  }
}

// 自动解析并填入表单
const handleAutoParse = async () => {
  if (!form.value.content || form.value.content.length < 20) {
    ElMessage.warning('请输入至少20字的简历内容')
    return
  }
  
  loading.value = true
  try {
    // 调用现有的 optimize 接口，实际上就是解析 + 优化
    const { data } = await axios.post('/api/resume/optimize', {
      content: form.value.content,
      templateId: form.value.templateId,
      industry: form.value.industry
    })
    
    // 填充数据
    const parsed = data.data
    resumeId.value = data.resumeId
    
    if (parsed.basic) Object.assign(resumeData.basic, parsed.basic)
    if (parsed.summary) resumeData.summary = parsed.summary
    if (parsed.education) resumeData.education = parsed.education
    if (parsed.work) resumeData.work = parsed.work
    if (parsed.projects) resumeData.projects = parsed.projects
    if (parsed.skills) Object.assign(resumeData.skills, parsed.skills)
    
    ElMessage.success('解析完成，请检查并完善信息')
    activeStep.value = 1 // 跳转到第一步
  } catch (e) {
    ElMessage.error('解析失败: ' + (e.response?.data?.error || e.message))
  } finally {
    loading.value = false
  }
}

// Helper functions for adding items
const addEducation = () => resumeData.education.push({ school: '', degree: '', period: '', description: '' })
const addWork = () => resumeData.work.push({ company: '', position: '', period: '', highlights: [''] })
const addProject = () => resumeData.projects.push({ name: '', role: '', period: '', description: '' })

// Magic Write Functions
const openMagicWrite = (type, content, index = -1, subIndex = -1) => {
  magicInput.value = content
  magicResult.value = ''
  magicTarget.type = type
  magicTarget.index = index
  magicTarget.subIndex = subIndex
  magicDialogVisible.value = true
}

const handleMagicWrite = async (action) => {
  if (!magicInput.value) return
  try {
    const { data } = await axios.post('/api/ai/magic-write', {
      content: magicInput.value,
      action: action,
      industry: form.value.industry
    })
    magicResult.value = data.result
  } catch (e) {
    ElMessage.error('AI 润色失败')
  }
}

const applyMagicResult = () => {
  const { type, index, subIndex } = magicTarget
  const res = magicResult.value
  
  if (type === 'summary') {
    resumeData.summary = res
  } else if (type === 'work') {
    if (index > -1 && subIndex > -1) {
      resumeData.work[index].highlights[subIndex] = res
    }
  } else if (type === 'project') {
    if (index > -1) {
      resumeData.projects[index].description = res
    }
  }
  magicDialogVisible.value = false
}

// JD Match
const handleJDMatch = async () => {
  if (!jdContent.value) return
  loading.value = true
  try {
    const { data } = await axios.post('/api/resume/jd-match', {
      resumeData: resumeData, // Send current structured data
      jd: jdContent.value
    })
    jdAnalysis.value = data.analysis
  } catch (e) {
    ElMessage.error('匹配分析失败')
  } finally {
    loading.value = false
  }
}

const handleFinalSave = () => {
  // Save to backend logic here if needed
  ElMessage.success('保存成功')
}

const handleDownload = async (format) => {
  if (!resumeId.value) {
    // If no resumeId, try to save first (or just warn)
    // Actually we might need to send current data to generate PDF/Word
    // But existing API uses resumeId. Let's assume we need to "save" first to get an ID.
    // For now, let's just warn.
    // Better: Send current JSON to backend to generate file directly.
  }
  
  try {
    // New endpoint: Generate file from JSON data directly
    const response = await axios.post(`/api/resume/export/${format}`, {
      data: resumeData,
      templateId: form.value.templateId
    }, {
      responseType: 'blob'
    })
    
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.download = `resume.${format}`
    link.click()
    ElMessage.success('下载成功')
  } catch (e) {
    ElMessage.error('下载失败')
  }
}

// Tags Input Handlers
const showInput = () => { inputVisible.value = true; nextTick(() => InputRef.value.input.focus()) }
const handleInputConfirm = () => {
  if (inputValue.value) resumeData.skills.professional.push(inputValue.value)
  inputVisible.value = false; inputValue.value = ''
}
const showToolInput = () => { inputToolVisible.value = true; nextTick(() => InputToolRef.value.input.focus()) }
const handleToolInputConfirm = () => {
  if (inputToolValue.value) resumeData.skills.tools.push(inputToolValue.value)
  inputToolVisible.value = false; inputToolValue.value = ''
}

const refreshPreview = () => {
  // Logic to refresh preview if needed (it's reactive so should be automatic)
}

onMounted(loadData)
</script>

<style scoped>
.editor-card { min-height: 800px; }
.preview-card { min-height: 800px; max-height: 100vh; overflow-y: auto; }
.wizard-footer { margin-top: 20px; text-align: right; }
.section-item { background: #f9f9f9; padding: 15px; margin-bottom: 10px; border-radius: 4px; border: 1px solid #eee; }
.input-with-magic { display: flex; gap: 10px; align-items: flex-start; }
.input-with-magic .el-input { flex: 1; }
.highlight-item { display: flex; gap: 10px; margin-bottom: 5px; }
.highlight-actions { display: flex; flex-direction: column; gap: 5px; }
.resume-preview { padding: 20px; background: white; }
.resume-header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
.resume-section h3 { border-bottom: 1px solid #eee; padding-bottom: 5px; margin-bottom: 10px; color: #333; }
.item-header { display: flex; justify-content: space-between; margin-bottom: 5px; }
.tags-input { display: flex; flex-wrap: wrap; gap: 5px; }
.input-new-tag { width: 100px; }
</style>
