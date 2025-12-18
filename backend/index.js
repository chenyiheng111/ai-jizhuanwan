const http = require('http');
const url = require('url');
const { StringDecoder } = require('string_decoder');

const PORT = 3000;

// 简单的内存存储
let chatHistory = [];

// 脑筋急转弯题目（适合用是/否/与此无关回答）
const brainTeasers = [
  {
    scenario: '有一个人在雨天不带伞，也没有躲雨，结果身上却一点都没湿，为什么？',
    answer: '因为这个人是在室内',
    keyPoints: ['室内', '没有外出', '在屋子里'],
    hints: ['与天气无关', '与位置有关', '与是否在户外有关']
  },
  {
    scenario: '什么东西越热越往上爬？',
    answer: '温度计',
    keyPoints: ['温度计', '温度指示', '测量温度的工具'],
    hints: ['与温度有关', '是一种工具', '用来测量的东西']
  },
  {
    scenario: '有一辆车，司机是小明，乘客是小红，请问这辆车是谁的？',
    answer: '这辆车是“有一辆车”中的“有”的',
    keyPoints: ['车的主人是“有”', '是“有一辆车”的“有”', '题目里的“有”'],
    hints: ['与题目文字游戏有关', '是题目中的某个字', '仔细看题目']
  },
  {
    scenario: '什么东西打破了才能吃？',
    answer: '鸡蛋',
    keyPoints: ['鸡蛋', '需要打破壳', '有壳的食物'],
    hints: ['是一种食物', '有外壳', '需要烹饪前处理']
  },
  {
    scenario: '有一个字，人人见了都会念错，请问是什么字？',
    answer: '“错”字',
    keyPoints: ['是“错”这个字', '题目中的“错”字', '本身就是错字'],
    hints: ['与字本身有关', '题目中提到的字', '文字游戏']
  }
];

// 游戏会话存储
const gameSessions = new Map();

// 生成随机ID
const generateId = () => Math.floor(Math.random() * 1000000);

// 检查是否需要结束游戏
const shouldEndGame = (session, userMessage) => {
  const lowerMessage = userMessage.toLowerCase();
  
  // 情况1：用户明确表示不想玩了或要答案
  if (lowerMessage.includes('不想玩') || lowerMessage.includes('要答案') || 
      lowerMessage.includes('答案是什么') || lowerMessage.includes('告诉我答案') ||
      lowerMessage.includes('不想猜了') || lowerMessage.includes('结束游戏')) {
    return true;
  }
  
  // 情况2：用户输入退出
  if (lowerMessage.includes('退出')) {
    return true;
  }
  
  // 情况3：超过10个问题
  if (session.questionCount >= 10) {
    return true;
  }
  
  // 情况4：用户几乎已经讲明了真相
  const currentTeaser = brainTeasers[session.currentQuestionIndex];
  for (const keyPoint of currentTeaser.keyPoints) {
    if (lowerMessage.includes(keyPoint.toLowerCase())) {
      return true;
    }
  }
  
  return false;
};

// 生成AI回答
const generateAiResponse = (session, userMessage) => {
  const lowerMessage = userMessage.toLowerCase();
  const currentTeaser = brainTeasers[session.currentQuestionIndex];
  
  // 增加问题计数
  session.questionCount++;
  
  // 检查是否需要结束游戏
  if (shouldEndGame(session, userMessage)) {
    return {
      content: `游戏结束！答案是：${currentTeaser.answer}【游戏已结束】`,
      gameEnded: true
    };
  }
  
  // 简单的逻辑：根据用户问题给出是/否/与此无关的回答
  // 这里是一个简化的实现，实际可以根据题目和用户问题的关系来决定回答
  const validAnswers = ['是', '否', '与此无关'];
  // 随机选择一个回答，实际应用中应该根据问题与题目的相关性来决定
  const aiAnswer = validAnswers[Math.floor(Math.random() * validAnswers.length)];
  
  // 简单的逻辑：如果用户问了5个问题以上，给出一些提示
  if (session.questionCount >= 5) {
    const randomHintIndex = Math.floor(Math.random() * currentTeaser.hints.length);
    const randomHint = currentTeaser.hints[randomHintIndex];
    return {
      content: `${aiAnswer}。提示：${randomHint}`,
      gameEnded: false
    };
  }
  
  return {
    content: aiAnswer,
    gameEnded: false
  };
};

// 创建HTTP服务器
const server = http.createServer((req, res) => {
  // 解析URL
  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname.replace(/^\/|\/$/g, '');
  const method = req.method.toLowerCase();
  const queryStringObject = parsedUrl.query;
  
  // 解析请求体
  const decoder = new StringDecoder('utf-8');
  let buffer = '';
  req.on('data', (data) => {
    buffer += decoder.write(data);
  });
  req.on('end', () => {
    buffer += decoder.end();
    
    // 设置CORS头
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // 处理OPTIONS请求
    if (method === 'options') {
      res.writeHead(200);
      res.end();
      return;
    }
    
    // 路由处理
    let chosenHandler;
    if (path === 'api/chat/history' && method === 'get') {
      chosenHandler = handlers.history;
    } else if (path === 'api/chat/start' && method === 'post') {
      chosenHandler = handlers.start;
    } else if (path === 'api/chat' && method === 'post') {
      chosenHandler = handlers.chat;
    } else if (path === 'api/chat/end' && method === 'post') {
      chosenHandler = handlers.end;
    } else {
      chosenHandler = handlers.notFound;
    }
    
    // 构造数据
    const data = {
      path,
      method,
      queryStringObject,
      payload: buffer ? JSON.parse(buffer) : {}
    };
    
    // 调用处理函数
    chosenHandler(data, (statusCode = 200, payload = {}) => {
      // 将payload转换为JSON字符串
      const payloadString = JSON.stringify(payload);
      
      // 返回响应
      res.setHeader('Content-Type', 'application/json');
      res.writeHead(statusCode);
      res.end(payloadString);
    });
  });
});

// 处理函数
const handlers = {};

// 获取历史记录
handlers.history = (data, callback) => {
  callback(200, chatHistory);
};

// 开始游戏
handlers.start = (data, callback) => {
  const { roomNumber } = data.payload;
  
  if (!roomNumber) {
    return callback(400, { error: '房间号不能为空' });
  }
  
  // 创建新的游戏会话
  const session = {
    roomNumber,
    currentQuestionIndex: Math.floor(Math.random() * brainTeasers.length), // 随机选择题目
    questionCount: 0,
    hasAskedKeyQuestions: false,
    messages: []
  };
  
  gameSessions.set(roomNumber, session);
  
  // 添加AI欢迎消息和题目
  const currentTeaser = brainTeasers[session.currentQuestionIndex];
  const welcomeMessage = `欢迎来到AI脑筋急转弯游戏！我是你的主持人。\n\n现在开始游戏，你的题目是：\n${currentTeaser.scenario}\n\n请用"是"、"否"或"与此无关"来回答我的问题。当你想结束游戏时，可以输入"退出"。`;
  
  session.messages.push({ sender: 'ai', content: welcomeMessage });
  
  callback(200, { content: welcomeMessage });
};

// 发送消息
handlers.chat = (data, callback) => {
  const { roomNumber, message } = data.payload;
  
  if (!roomNumber || !message) {
    return callback(400, { error: '房间号和消息不能为空' });
  }
  
  const session = gameSessions.get(roomNumber);
  
  if (!session) {
    return callback(404, { error: '游戏会话不存在，请先开始游戏' });
  }
  
  // 添加用户消息
  session.messages.push({ sender: 'user', content: message });
  
  // 生成AI响应
  const response = generateAiResponse(session, message);
  
  // 添加AI响应
  session.messages.push({ sender: 'ai', content: response.content });
  
  // 如果游戏结束，保存历史记录并删除会话
  if (response.gameEnded) {
    chatHistory.push({
      id: generateId(),
      roomNumber,
      createdAt: new Date().toISOString(),
      messages: [...session.messages]
    });
    gameSessions.delete(roomNumber);
  }
  
  callback(200, { content: response.content });
};

// 结束游戏
handlers.end = (data, callback) => {
  const { roomNumber } = data.payload;
  
  if (!roomNumber) {
    return callback(400, { error: '房间号不能为空' });
  }
  
  const session = gameSessions.get(roomNumber);
  
  if (session) {
    const currentTeaser = brainTeasers[session.currentQuestionIndex];
    // 添加结束消息
    const endMessage = `游戏已结束！答案是：${currentTeaser.answer}【游戏已结束】`;
    session.messages.push({ sender: 'ai', content: endMessage });
    
    // 保存到历史记录
    chatHistory.push({
      id: generateId(),
      roomNumber,
      createdAt: new Date().toISOString(),
      messages: [...session.messages]
    });
    
    // 结束会话
    gameSessions.delete(roomNumber);
    
    callback(200, { content: endMessage });
  } else {
    callback(200, { content: '游戏会话不存在【游戏已结束】' });
  }
};

// 404处理
handlers.notFound = (data, callback) => {
  callback(404, { error: 'Not found' });
};

// 启动服务器
server.listen(PORT, () => {
  console.log(`服务器正在运行，监听端口 ${PORT}`);
  console.log('API接口：');
  console.log('- GET  /api/chat/history   - 获取历史对话记录');
  console.log('- POST /api/chat/start     - 开始游戏');
  console.log('- POST /api/chat           - 发送消息');
  console.log('- POST /api/chat/end       - 结束游戏');
});
