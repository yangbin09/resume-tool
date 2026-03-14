import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import Dashboard from './views/Dashboard.vue'
import Editor from './views/Editor.vue'
import Templates from './views/Templates.vue'
import History from './views/History.vue'
import Settings from './views/Settings.vue'

const routes = [
  { path: '/', name: 'Dashboard', component: Dashboard },
  { path: '/editor', name: 'Editor', component: Editor },
  { path: '/editor/:id', name: 'EditorEdit', component: Editor },
  { path: '/templates', name: 'Templates', component: Templates },
  { path: '/history', name: 'History', component: History },
  { path: '/settings', name: 'Settings', component: Settings }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

const app = createApp(App)
app.use(router)
app.use(ElementPlus)
app.mount('#app')
