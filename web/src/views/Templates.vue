<template>
  <div class="templates">
    <div class="page-header">
      <h1 class="page-title">🎨 模板中心</h1>
    </div>

    <div class="template-grid">
      <el-card 
        v-for="t in templates" 
        :key="t.id" 
        class="template-card"
        :class="{ active: selected === t.id }"
        @click="selected = t.id"
      >
        <div class="template-preview" :style="{ background: getTemplatePreview(t.id) }">
          <div class="preview-cover">
            <span>{{ t.name }}</span>
          </div>
        </div>
        <template #footer>
          <div class="template-name">{{ t.name }}</div>
          <div class="template-category">{{ t.category }}</div>
        </template>
      </el-card>
    </div>

    <div v-if="selected" style="margin-top: 20px; text-align: center;">
      <el-button type="primary" size="large" @click="useTemplate">
        使用此模板
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'

const router = useRouter()
const templates = ref([])
const selected = ref(null)

const templateColors = {
  1: 'linear-gradient(135deg, #1a365d 0%, #2c5282 100%)',
  2: '#fafafa',
  3: 'linear-gradient(135deg, #004488 0%, #0066cc 100%)',
  4: 'linear-gradient(135deg, #2d3748 0%, #4a5568 100%)',
  5: 'linear-gradient(135deg, #dd6b20 0%, #ed8936 100%)',
  6: 'linear-gradient(135deg, #276749 0%, #38a169 100%)',
  7: 'linear-gradient(135deg, #744210 0%, #b7791f 100%)',
  8: '#000'
}

const getTemplatePreview = (id) => templateColors[id] || '#409eff'

const loadTemplates = async () => {
  try {
    const { data } = await axios.get('/api/templates')
    templates.value = data
  } catch (e) {
    console.error('加载模板失败:', e)
  }
}

const useTemplate = () => {
  router.push({ path: '/editor', query: { template: selected.value } })
}

onMounted(loadTemplates)
</script>

<style scoped>
.template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.template-card {
  cursor: pointer;
  transition: all 0.3s;
}

.template-card:hover {
  transform: translateY(-5px);
}

.template-card.active {
  border-color: #409eff;
  box-shadow: 0 0 10px rgba(64, 158, 255, 0.3);
}

.template-preview {
  height: 120px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-cover {
  color: #fff;
  font-size: 16px;
  font-weight: bold;
  text-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

.template-name {
  font-weight: 600;
  margin-bottom: 5px;
}

.template-category {
  font-size: 12px;
  color: #909399;
}
</style>
