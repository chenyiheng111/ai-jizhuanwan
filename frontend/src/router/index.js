import { createRouter, createWebHistory } from 'vue-router'
import FirstPage from '../views/FirstPage.vue'
import SecondPage from '../views/SecondPage.vue'

const routes = [
  {
    path: '/',
    name: 'FirstPage',
    component: FirstPage
  },
  {
    path: '/chat',
    name: 'SecondPage',
    component: SecondPage
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router