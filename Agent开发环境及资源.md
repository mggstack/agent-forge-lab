# Agent 开发环境 / 资源

> 本文档列出了完成 Agent 开发路线图所需的开发环境、工具和第三方资源。

---

# 1. 开发环境

## Operating System

- macOS（推荐）
- Linux
- Windows（WSL2 推荐）

---

## Runtime

- Node.js (LTS)
- npm / pnpm

---

## IDE

- Cursor
- VS Code

---

## Version Control

- Git
- GitHub

---

# 2. LLM Provider

至少准备一个支持 Function Calling 的模型。

推荐：

- OpenAI
- Gemini
- Claude
- Qwen
- DeepSeek

需要：

- API Key

---

# 3. Backend Framework

任选其一：

- Express
- Fastify
- NestJS

---

# 4. HTTP Client

- fetch
- Axios

---

# 5. Database

关系数据库：

- PostgreSQL

缓存：

- Redis（后期）

---

# 6. ORM

任选：

- Prisma
- Drizzle ORM

---

# 7. Vector Database（RAG）

任选：

- pgvector
- Chroma
- Milvus
- Pinecone

---

# 8. Embedding Model

任选：

- OpenAI Embedding
- Gemini Embedding
- Qwen Embedding
- BGE

---

# 9. File Storage

开发阶段：

- Local Storage

生产：

- S3 Compatible Storage

---

# 10. MCP

准备：

- MCP Client
- MCP Server

建议体验：

- Filesystem
- GitHub
- Browser
- PostgreSQL

---

# 11. Agent Framework（可选）

建议先原生 API。

后续可体验：

- LangGraph
- Mastra
- OpenAI Agents SDK
- AutoGen
- CrewAI

---

# 12. 调试工具

API：

- Postman
- Bruno

数据库：

- TablePlus
- DBeaver

---

# 13. 部署平台

任选：

- Railway
- Northflank
- Render

---

# 14. 学习资源

官方文档：

- OpenAI
- Anthropic
- Google AI
- MCP
- LangGraph

---

# 15. Agent 开发路线对应资源

| Phase | 新增资源 |
|------|----------|
| Chat Agent | LLM API |
| Resume Agent | JSON Schema |
| Weather Agent | Function Calling |
| Travel Agent | Tool Calling |
| Knowledge Agent | PostgreSQL、pgvector、Embedding |
| Vision Agent | Vision API |
| Image Agent | Image Generation API |
| Meeting Agent | Speech API |
| Document Agent | File API |
| Developer Agent | MCP Server |
| Coding Agent | Agent Runtime |
| Autonomous Agent | Memory、Planning、RAG、MCP |
