<template>
  <div class="chat-page">
    <div class="header">
      <h2>AI 急转弯</h2>
      <div class="header-buttons">
        <div class="room-info">房间号: {{ roomNumber }}</div>
        <a-button @click="showHistory = true">查看历史</a-button>
      </div>
    </div>
    
    <div class="message-container">
      <div 
        v-for="(message, index) in messages" 
        :key="index"
        class="message-item"
        :class="message.sender === 'ai' ? 'ai-message' : 'user-message'"
      >
        <div class="avatar">
          <img 
            :src="message.sender === 'ai' ? aiAvatar : userAvatar" 
            alt="avatar"
          >
        </div>
        <div class="message-content">
          {{ message.content }}
        </div>
      </div>
    </div>
    
    <div class="input-area">
      <div class="control-buttons">
        <a-button 
          type="primary" 
          @click="startGame" 
          :disabled="gameStarted"
        >
          开始
        </a-button>
        <a-button 
          danger 
          @click="endGame" 
          :disabled="gameEnded"
        >
          结束
        </a-button>
      </div>
      
      <div class="input-row">
        <a-input
          v-model:value="inputText"
          placeholder="请输入消息..."
          @keyup.enter="sendMessage"
        />
        <a-button type="primary" @click="sendMessage">发送</a-button>
      </div>
    </div>
    
    <!-- 历史记录弹窗 -->
    <a-modal
      v-model:open="showHistory"
      title="往期对话记录"
      width="800px"
      @ok="showHistory = false"
      @cancel="showHistory = false"
    >
      <div class="history-list">
        <div 
          v-for="(record, index) in historyRecords" 
          :key="index"
          class="history-item"
          @click="viewHistoryRecord(record)"
        >
          <div class="history-info">
            <div class="history-room">房间号: {{ record.roomNumber }}</div>
            <div class="history-date">{{ formatDate(record.createdAt) }}</div>
          </div>
          <div class="history-preview">{{ record.messages[0]?.content || '无消息' }}</div>
        </div>
        
        <div v-if="historyRecords.length === 0" class="no-history">
          暂无对话记录
        </div>
      </div>
    </a-modal>
    
    <!-- 历史记录详情弹窗 -->
    <a-modal
      v-model:open="showHistoryDetail"
      title="对话详情"
      width="800px"
      @ok="showHistoryDetail = false"
      @cancel="showHistoryDetail = false"
    >
      <div class="history-detail">
        <div class="detail-header">
          <div class="detail-room">房间号: {{ currentHistory?.roomNumber }}</div>
          <div class="detail-date">{{ formatDate(currentHistory?.createdAt) }}</div>
        </div>
        <div class="detail-messages">
          <div 
            v-for="(message, index) in currentHistory?.messages" 
            :key="index"
            class="message-item"
            :class="message.sender === 'ai' ? 'ai-message' : 'user-message'"
          >
            <div class="avatar">
              <img 
                :src="message.sender === 'ai' ? aiAvatar : userAvatar" 
                alt="avatar"
              >
            </div>
            <div class="message-content">
              {{ message.content }}
            </div>
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Button, Input, Modal, message } from 'ant-design-vue'
import axios from 'axios'

// 创建axios实例
const apiClient = axios.create({
  baseURL: '/api', // 使用相对路径，通过Vite代理访问后端
  timeout: 10000
})

// 房间号生成
const roomNumber = ref(Math.floor(Math.random() * 1000000))

// 消息列表
const messages = ref([])

// 输入框内容
const inputText = ref('')

// 游戏状态
const gameStarted = ref(false)
const gameEnded = ref(false)
const loading = ref(false)

// 头像
const aiAvatar = 'https://via.placeholder.com/40?text=AI'
const userAvatar = 'https://via.placeholder.com/40?text=ME'

// 历史记录相关
const showHistory = ref(false)
const showHistoryDetail = ref(false)
const historyRecords = ref([])
const currentHistory = ref(null)

// 开始游戏
const startGame = async () => {
  if (!gameStarted.value) {
    loading.value = true
    try {
      const response = await apiClient.post('/chat/start', {
        roomNumber: roomNumber.value
      })
      
      const aiMessage = response.data.content
      messages.value.push({ sender: 'ai', content: aiMessage })
      gameStarted.value = true
      
      // 检查游戏是否结束
      if (aiMessage.includes('【游戏已结束】')) {
        gameEnded.value = true
      }
      
      message.success('游戏已开始')
    } catch (error) {
      console.error('开始游戏失败:', error)
      message.error('开始游戏失败，请重试')
    } finally {
      loading.value = false
    }
  }
}

// 发送消息
const sendMessage = async () => {
  if (!inputText.value.trim() || loading.value) return
  
  const userMessage = inputText.value
  // 添加用户消息
  messages.value.push({ sender: 'user', content: userMessage })
  
  // 检查是否输入了"开始"
  if (userMessage === '开始' && !gameStarted.value) {
    await startGame()
  } else {
    loading.value = true
    try {
      const response = await apiClient.post('/chat', {
        roomNumber: roomNumber.value,
        message: userMessage
      })
      
      const aiMessage = response.data.content
      messages.value.push({ sender: 'ai', content: aiMessage })
      
      // 检查游戏是否结束
      if (aiMessage.includes('【游戏已结束】')) {
        gameEnded.value = true
      }
    } catch (error) {
      console.error('发送消息失败:', error)
      message.error('发送消息失败，请重试')
    } finally {
      loading.value = false
    }
  }
  
  // 清空输入框
  inputText.value = ''
}

// 结束游戏
const endGame = async () => {
  if (!gameEnded.value && !loading.value) {
    loading.value = true
    try {
      const response = await apiClient.post('/chat/end', {
        roomNumber: roomNumber.value
      })
      
      messages.value.push({ sender: 'user', content: '结束' })
      messages.value.push({ sender: 'ai', content: response.data.content })
      gameEnded.value = true
      
      message.info('游戏已结束')
    } catch (error) {
      console.error('结束游戏失败:', error)
      message.error('结束游戏失败，请重试')
    } finally {
      loading.value = false
    }
  }
}

// 获取历史记录
const fetchHistoryRecords = async () => {
  loading.value = true
  try {
    const response = await apiClient.get('/chat/history')
    historyRecords.value = response.data
  } catch (error) {
    console.error('获取历史记录失败:', error)
    message.error('获取历史记录失败，请重试')
  } finally {
    loading.value = false
  }
}

// 查看历史记录详情
const viewHistoryRecord = (record) => {
  currentHistory.value = record
  showHistory.value = false
  showHistoryDetail.value = true
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// 页面加载时的初始化
onMounted(() => {
  // 页面加载时获取历史记录
  fetchHistoryRecords()
})
</script>

<style scoped>
.chat-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f0f2f5;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background-color: #1890ff;
  color: white;
}

.header h2 {
  margin: 0;
  font-size: 24px;
}

.room-info {
  background-color: rgba(255, 255, 255, 0.2);
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
}

.message-container {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  background-color: #e6f7ff;
}

.message-item {
  display: flex;
  margin-bottom: 20px;
  align-items: flex-start;
}

.ai-message {
  flex-direction: row;
}

.user-message {
  flex-direction: row-reverse;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  overflow: hidden;
  margin: 0 12px;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.message-content {
  max-width: 60%;
  padding: 12px 16px;
  border-radius: 18px;
  font-size: 16px;
  line-height: 1.5;
}

.ai-message .message-content {
  background-color: white;
  border-bottom-left-radius: 4px;
}

.user-message .message-content {
  background-color: #1890ff;
  color: white;
  border-bottom-right-radius: 4px;
}

.input-area {
  padding: 20px;
  background-color: white;
  border-top: 1px solid #e8e8e8;
}

.control-buttons {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.input-row {
  display: flex;
  gap: 12px;
}

.input-row :deep(.ant-input) {
  flex: 1;
  font-size: 16px;
}

.input-row :deep(.ant-btn) {
  font-size: 16px;
}

/* 历史记录样式 */
.history-list {
  max-height: 400px;
  overflow-y: auto;
}

.history-item {
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background-color 0.3s;
}

.history-item:hover {
  background-color: #f5f5f5;
}

.history-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.history-room {
  font-weight: 500;
  color: #1890ff;
}

.history-date {
  font-size: 12px;
  color: #999;
}

.history-preview {
  font-size: 14px;
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.no-history {
  text-align: center;
  padding: 40px 0;
  color: #999;
}

/* 历史记录详情样式 */
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f0f0f0;
}

.detail-room {
  font-weight: 500;
  font-size: 16px;
}

.detail-date {
  font-size: 12px;
  color: #999;
}

.detail-messages {
  max-height: 400px;
  overflow-y: auto;
  padding: 0 10px;
}
</style>