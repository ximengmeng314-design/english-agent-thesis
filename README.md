# 📘 小学英语智能语伴系统 (Smart English Learning Agent)

> **基于知识图谱与大语言模型的个性化英语学习平台**
>
> *Thesis Project: Design and Implementation of a Primary School English Vocabulary Agent*

## 📖 项目简介

本项目是一个集成了**知识图谱可视化**、**AI 智能对话**以及**个性化学习数据分析**的英语学习系统。旨在通过可视化的方式帮助学生构建单词语义网络，并利用大语言模型（DeepSeek LLM）提供具备上下文记忆的智能助教服务，实现“因材施教”的学习体验。

---

## 🏗️ 系统架构 (System Architecture)

```mermaid
graph TD
    User[学生/用户] -->|交互| Frontend[Vue 3 前端]
    Frontend -->|可视化| D3[D3.js 知识图谱]
    Frontend -->|HTTP请求| Backend[Node.js/Express 后端]
    
    subgraph Data Layer [数据层]
        DB[(MySQL 数据库)]
        LLM[DeepSeek 大模型 API]
    end
    
    Backend -->|CRUD| DB
    Backend -->|对话推理| LLM
    DB -->|历史记忆| Backend
    ✨ 核心功能 (Key Features)
1. 🕸️ 交互式知识图谱 (Interactive Knowledge Graph)
可视化学习：利用 D3.js 将单词间的关系（近义词、相关词）以力导向图呈现。

深度探索：点击节点可展开子图谱，并在右侧详情卡片中查看释义、例句及用法。

2. 🤖 具备记忆的 AI 语伴 (Context-Aware AI Tutor)
智能对话：基于 DeepSeek API，扮演小学英语助教角色，通过鼓励性语言引导学习。

上下文记忆：后端存储最近 10 条对话记录，AI 能理解“翻译上面那个词”等指代性指令。

实时反馈：支持流式对话体验，已接入真实数据库存储聊天历史。

3. 📊 个性化数据驾驶舱 (Student Dashboard)
能力雷达图：基于真实学习行为，动态计算学生的 形式 (Form)、意义 (Meaning)、用法 (Usage) 三维能力值。

活动时间线：精确到秒的 Timeline，记录登录、学习单词、获得徽章等全链路操作日志。

真实数据统计：展示等级 (Lv)、经验值 (EXP)、连续打卡天数等 Gamification 元素。

4. 👨‍🏫 教师/管理员后台 (Admin Panel)
权限控制：基于 Role-Based Access Control (RBAC)，只有管理员可访问后台。

全校监控：查看所有学生的学习进度、互动次数及活跃状态。

🛠️ 技术栈 (Tech Stack)
前端 (Frontend)  前端（前端）
框架: Vue 3 (Composition API) + Vite
框架 ：Vue 3（组合 API）+Vite

可视化: D3.js (知识图谱绘制)

UI/样式: CSS3 (Grid/Flex布局), 响应式设计, 玻璃拟态风格

路由: Vue Router 4
路由 ：Vue 路由器 4

后端 (Backend)
运行时: Node.js

框架: Express.js
框架 : Express.js

API: RESTful API 设计
API ：RESTful API 设计

数据库 & 数据处理 (Data)
数据库: MySQL 8.0 (存储用户、进度、聊天、日志)

数据脚本: Python (Pandas) - 用于清洗词汇表 (final_vocab.csv) 和构建图谱关系。

LLM: DeepSeek-V3 API
LLM ：DeepSeek-V3 API

📂 项目结构说明 (Project Structure)
english-agent-thesis/
├── data-scripts/              # 🐍 Python 数据处理脚本
│   ├── clean-csv.py           # 清洗原始词汇数据
│   ├── get_data.py            # 爬取或生成词汇关系
│   └── custom_relations.csv   # 自定义图谱关系数据
│
├── english-server/            # 🚀 Node.js 后端服务
│   ├── server.js              # 核心入口 (API 路由、DB 连接、业务逻辑)
│   └── package.json           # 后端依赖配置
│
├── src/                       # ⚡ Vue 3 前端源码
│   ├── components/            # 公共组件
│   │   ├── KnowledgeGraph.vue # [核心] D3.js 力导向图组件
│   │   ├── KnowledgeCard.vue  # [核心] 右侧单词详情 & 学习卡片
│   │   └── StoryCard.vue      # 每日故事组件
│   │
│   ├── views/                 # 页面视图
│   │   ├── HomeView.vue       # [主页] 图谱 + 聊天 + 学习主控台
│   │   ├── LoginView.vue      # [登录] 分屏设计 + 注册逻辑
│   │   ├── ProfileView.vue    # [个人] 雷达图 + 时间线看板
│   │   └── AdminView.vue      # [后台] 教师管理界面
│   │
│   ├── router/                # 路由配置 (含权限拦截)
│   ├── App.vue                # 根组件 (全应用状态管理)
│   └── main.js                # 入口文件
│
└── package.json               # 前端依赖配置
💾 数据库设计 (Database Schema)
系统包含 4 张核心数据表，通过 user_id 实现数据隔离：

users: 用户基础信息（账号、密码、昵称、头像、角色 role）。

user_progress: 学习进度表（记录谁学了哪个单词，用于计算经验值和雷达图 Meaning 维度）。

chat_history: 聊天记录表（存储 User 和 Assistant 的对话，用于 AI 上下文记忆和雷达图 Usage 维度）。

user_logs: 行为日志表（记录 login/join/learn 等操作，用于生成时间线 Timeline）。

🚀 快速开始 (Getting Started)
1. 环境准备
Node.js > 16.0

MySQL > 5.7  MySQL 版本 > 5.7

Python > 3.8 (仅处理数据时需要)

2. 数据库配置
请在 MySQL 中创建一个名为 kids_english_db 的数据库，并执行建表语句（参见项目文档 db_schema.sql），或确保包含上述 4 张核心表。

修改 english-server/server.js 中的连接配置：
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '666liuyijia', // 
  database: 'kids_english_db'
});
3. 启动后端
Bash  

cd english-server
npm install
node server.js
# 输出: 🚀 真实后端已启动: http://localhost:3000
4. 启动前端
Bash  
# 回到根目录
npm install
npm run dev
# 输出:  Local:   http://localhost:5173/
📝 创新点与总结 (Technical Highlights)
全栈数据闭环：从前端交互到后端 API，再到数据库存储，实现了完整的数据流转，而非仅有静态页面。

算法驱动的评价体系：摒弃传统的单一分数评价，采用多维度的雷达图算法（形式/意义/用法），更科学地反映语言能力。

大模型落地应用：不仅仅是调用 API，还实现了基于滑动窗口（Sliding Window）的历史上下文管理，解决了 LLM“遗忘”的问题。