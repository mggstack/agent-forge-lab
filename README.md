# AgentForge Lab — AI Agent 工程实战开发指引

一套面向开发者的渐进式 AI Agent 工程实战指引与交互式离线 HTML 手册。通过**一个持续演进的统一全栈项目（`AgentForge Lab`）**，系统串联现代 LLM API 能力、Agent 核心原理、12 阶段工程开发、主流智能体协议（MCP / A2A / ACP / ANP）以及真实业务场景落地。

## 快速开始

交互式指引采用零外部依赖的模块化静态页面，支持直接通过 `file://` 离线打开：

```bash
# macOS
open guide/index.html

# Linux
xdg-open guide/index.html
```

或启动零依赖本地开发服务器预览：

```bash
pnpm run dev
# 访问 http://127.0.0.1:4173
```

## 本地 CI 与部署到 Cloudflare Pages

项目内置本地 CI 校验与 Cloudflare Pages 一键部署脚本（自动读取根目录 `.env`，`.env` 已在 `.gitignore` 中忽略）：

1. 复制环境变量模板并填入你的 Cloudflare 凭证：
   ```bash
   cp .env.example .env
   ```
   需在 `.env` 中填写：
   - `CLOUDFLARE_API_TOKEN`（需具备 `Cloudflare Pages: Edit` 权限）
   - `CLOUDFLARE_ACCOUNT_ID`（32 位账户 ID）
   - `CF_PAGES_PROJECT_NAME`（默认 `agent-forge-lab`，首次部署不存在时自动创建）
   - `CF_PAGES_BRANCH`（默认 `main`）

2. 运行本地 CI 校验与部署命令：
   ```bash
   # 仅运行静态资源、JS 语法、HTML 语义与内容完整性检查
   pnpm run ci

   # 预演部署流程（校验站点 + 检查 .env，不上传）
   pnpm run deploy:cf:dry

   # 正式部署到 Cloudflare Pages（自动先跑 CI，再通过 Wrangler 发布 guide/）
   pnpm run deploy:cf

   # 部署预览分支（preview-YYYY-MM-DD）
   pnpm run deploy:cf:preview
   ```

## 仓库结构

```text
.
├── LLM_API_总览图.md            # 14 项现代 LLM API 能力与 7 步推荐学习顺序
├── Agent开发路线图.md           # Phase 0 – Phase 11 渐进式 Agent 实战路线图
├── Agent开发环境及资源.md       # 全栈开发环境、技术栈、调试与部署资源清单
└── guide/                       # 交互式 HTML 开发指引（零 CDN 依赖，离线可用）
    ├── index.html               # 主入口页面（支持浅/深色切换、搜索、进度持久化）
    ├── styles/
    │   ├── tokens.css           # 设计令牌与双主题变量（light-dark + 降级回退）
    │   └── layout.css           # 响应式布局、原生折叠动画与打印样式
    ├── data/
    │   ├── capabilities.js      # 14 项 LLM API、7 步学习主线与环境/脚手架模板
    │   ├── phases-core.js       # Phase 0–3（Chat / Resume / Weather / Travel）
    │   ├── phases-multimodal.js # Phase 4–8（Knowledge RAG / Vision / Image / Meeting / Document）
    │   ├── phases-agentic.js    # Phase 9–11（Developer MCP / Coding / Autonomous）
    │   ├── scenarios.js         # 8 大应用场景、架构选型矩阵、框架演进与生产 5 大支柱
    │   └── protocols.js         # A2A、ACP（双协议辨析）、ANP 专题与四大协议对比表
    └── js/
        ├── simulator.js         # 交互式 Agent Loop 模拟器（Weather / RAG / Coding MCP）
        └── app.js               # 渲染、筛选搜索、localStorage 进度持久化与代码复制
```

## 12 阶段递进路线（Phase 0 – Phase 11）

| 阶段组 | 包含 Agent | 核心掌握能力 |
|---|---|---|
| **基础与工具（Phase 0–3）** | Chat / Resume / Weather / Travel Agent | 多轮对话、SSE Streaming、JSON Schema、Batch、Function / Tool Calling 循环 |
| **知识与多模态（Phase 4–8）** | Knowledge / Vision / Image / Meeting / Document Agent | PostgreSQL + pgvector RAG、Rerank、Vision、Image Gen、Audio (STT/TTS)、File API |
| **协议与自主智能体（Phase 9–11）** | Developer / Coding / Autonomous Agent | MCP Server 联动、Plan-Execute-Verify 沙箱 Runtime、Memory + Planning + HITL |

## 智能体协议专题

指引包含以下四大核心协议的原理拆解、代码骨架与分层对比：
- **MCP（Model Context Protocol）**：单个 Agent ↔ 本地工具 / 数据库 / 文件系统
- **A2A（Agent2Agent Protocol）**：跨框架、跨企业的有状态 Task 协作与 Agent Card 发现
- **ACP（Agent Client Protocol & Agent Communication Protocol）**：辨析 IDE↔Coding Agent（`stdio` JSON-RPC）与多框架 REST 通信协议
- **ANP（Agent Network Protocol）**：面向开放互联网的 W3C DID（`did:wba`）身份认证与元协议动态协商

## 推荐技术栈

- **Runtime & 包管理**：Node.js (LTS) + `pnpm` + TypeScript
- **后端与校验**：Fastify / Express / NestJS + 原生 `fetch` + Zod
- **数据与向量层**：PostgreSQL + `pgvector` + Drizzle ORM / Prisma + Redis
- **开发原则**：先原生 API 吃透消息协议与 `while` 工具循环，再按复杂度平滑迁移至 LangGraph / Mastra / OpenAI Agents SDK 等框架
