# 📘 小学英语智能语伴系统 (Smart English Learning Agent)

![Vue.js](https://img.shields.io/badge/Vue.js-3.0-4FC08D?style=flat&logo=vue.js)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat&logo=node.js)
![MySQL](https://img.shields.io/badge/Database-MySQL-4479A1?style=flat&logo=mysql)
![DeepSeek](https://img.shields.io/badge/LLM-DeepSeek-blue?style=flat)

> **基于知识图谱与大语言模型的个性化英语学习平台**
>
> *Thesis Project: Design and Implementation of a Primary School English Vocabulary Agent*

---

## 📖 项目简介 (Introduction)

本项目是一个集成了**知识图谱可视化**、**AI 智能对话**以及**个性化学习数据分析**的英语学习系统。旨在通过 D3.js 可视化技术帮助学生构建单词语义网络，并利用大语言模型（DeepSeek LLM）提供具备上下文记忆的智能助教服务，实现“因材施教”的沉浸式学习体验。

---

## 🏗️ 系统架构 (System Architecture)

```mermaid
graph TD
    User[学生/用户] -->|交互| Frontend[Vue 3 前端]
    Frontend -->|可视化渲染| D3[D3.js 知识图谱]
    Frontend -->|API 请求| Backend[Node.js/Express 后端]
    
    subgraph Data Layer [数据层]
        DB[(MySQL 数据库)]
        LLM[DeepSeek 大模型 API]
    end
    
    Backend -->|CRUD 操作| DB
    Backend -->|对话推理| LLM
    DB -->|历史记忆| Backend