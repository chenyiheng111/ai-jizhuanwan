<template>
  <div class="first-page">
    <h1 class="title">AI 急转弯</h1>
    <a-button type="primary" size="large" class="start-button" @click="startGame">
      点击开始
    </a-button>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { Button } from 'ant-design-vue'

const router = useRouter()

const startGame = () => {
  router.push('/chat')
}
</script>

<style scoped>
.first-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background-color: #f0f2f5;
}

.title {
  font-size: 48px;
  font-weight: bold;
  color: #1890ff;
  margin-bottom: 40px;
}

.start-button {
  font-size: 24px;
  padding: 16px 48px;
}
</style>