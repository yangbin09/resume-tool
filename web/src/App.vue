<template>
  <el-container class="app-container">
    <el-aside width="200px">
      <div class="logo">📄 简历工具</div>
      <el-menu :default-active="$route.path" router>
        <el-menu-item index="/">
          <span>📊 概览</span>
        </el-menu-item>
        <el-menu-item index="/editor">
          <span>✏️ 编辑</span>
        </el-menu-item>
        <el-menu-item index="/templates">
          <span>🎨 模板</span>
        </el-menu-item>
        <el-menu-item index="/history">
          <span>📚 历史</span>
        </el-menu-item>
        <el-menu-item index="/settings">
          <span>⚙️ 设置</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-main>
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup>
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: #f5f7fa;
}

.app-container {
  min-height: 100vh;
}

.logo {
  padding: 20px;
  font-size: 18px;
  font-weight: bold;
  color: #409eff;
  text-align: center;
  border-bottom: 1px solid #e4e7ed;
}

.el-aside {
  background: #fff;
  box-shadow: 2px 0 8px rgba(0,0,0,0.05);
}

.el-menu {
  border: none;
}

.el-menu-item {
  height: 50px;
  line-height: 50px;
}

.el-menu-item.is-active {
  background: #ecf5ff;
  color: #409eff;
}

.el-main {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}
</style>
