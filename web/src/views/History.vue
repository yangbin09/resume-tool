<template>
  <div class="history">
    <div class="page-header">
      <h1 class="page-title">📚 历史记录</h1>
    </div>

    <el-card>
      <el-table :data="resumes" stripe>
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="name" label="姓名" />
        <el-table-column prop="title" label="职位" />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="template_id" label="模板" width="80" />
        <el-table-column prop="created_at" label="创建时间">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button size="small" @click="viewResume(row)">查看</el-button>
            <el-button size="small" type="danger" @click="deleteResume(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="margin-top: 20px; text-align: center;">
        <el-pagination
          v-model:current-page="page"
          :page-size="20"
          :total="total"
          layout="prev, pager, next"
          @current-change="loadResumes"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

const router = useRouter()
const resumes = ref([])
const page = ref(1)
const total = ref(0)

const getStatusType = (status) => {
  const map = { draft: 'info', optimized: 'success', diagnosed: 'warning', completed: 'primary' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { draft: '草稿', optimized: '已优化', diagnosed: '已诊断', completed: '已完成' }
  return map[status] || status
}

const formatDate = (date) => {
  return new Date(date).toLocaleString('zh-CN')
}

const loadResumes = async () => {
  try {
    const { data } = await axios.get('/api/resumes', { params: { page: page.value } })
    resumes.value = data
  } catch (e) {
    console.error('加载失败:', e)
  }
}

const viewResume = (row) => {
  router.push(`/editor/${row.id}`)
}

const deleteResume = async (row) => {
  try {
    await ElMessageBox.confirm('确定删除这条记录吗？', '提示', {
      type: 'warning'
    })
    await axios.delete(`/api/resumes/${row.id}`)
    ElMessage.success('删除成功')
    loadResumes()
  } catch (e) {
    if (e !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

onMounted(loadResumes)
</script>

<style scoped>
</style>
