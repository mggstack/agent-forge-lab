# RawLoop — AI Agent 工程实战手册

> **在线阅读**：[https://rawloop.pages.dev/](https://rawloop.pages.dev/) ｜ **协议专题**：[/protocols/](https://rawloop.pages.dev/protocols/) ｜ **路线图专题**：[/roadmap/](https://rawloop.pages.dev/roadmap/) ｜ **English**：[/en/](https://rawloop.pages.dev/en/) ｜ **AI 索引**：[llms.txt](https://rawloop.pages.dev/llms.txt)

一套面向全栈与后端开发者的渐进式 AI Agent 工程实战手册与交互式离线 HTML 指引。通过**一个持续演进的统一全栈项目（`RawLoop`：原生 API 手写 Loop、后按需上框架）**，系统串联 14 项现代 LLM API 能力、Phase 0–11 工程开发、MCP / A2A / ACP / ANP 四大智能体协议以及真实业务场景落地。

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

## 本地 CI、IndexNow 与部署到 Cloudflare Pages

项目内置本地 CI 校验、IndexNow 索引推送与 Cloudflare Pages 一键部署脚本（自动读取根目录 `.env`，`.env` 已在 `.gitignore` 中忽略）：

1. 复制环境变量模板并填入你的 Cloudflare 凭证：
   ```bash
   cp .env.example .env
   ```
   需在 `.env` 中填写：
   - `CLOUDFLARE_API_TOKEN`（需具备 `Cloudflare Pages: Edit` 权限）
   - `CLOUDFLARE_ACCOUNT_ID`（32 位账户 ID）
   - `CF_PAGES_PROJECT_NAME`（默认 `rawloop`，首次部署不存在时自动创建）
   - `CF_PAGES_BRANCH`（默认 `main`）

2. 运行本地 CI 校验、部署与 IndexNow 推送命令：
   ```bash
   # 仅运行静态资源、JS 语法、HTML 语义与 SEO/GEO 完整性检查
   pnpm run ci

   # 预演部署流程（校验站点 + 检查 .env，不上传）
   pnpm run deploy:cf:dry

   # 正式部署到 Cloudflare Pages（自动先跑 CI，再通过 Wrangler 发布 guide/）
   pnpm run deploy:cf

   # 部署预览分支（preview-YYYY-MM-DD）
   pnpm run deploy:cf:preview

   # 线上发版后向 IndexNow（Bing 等）提交最新页面 URL
   pnpm run indexnow
   ```

## 仓库结构

```text
.
├── LLM_API_总览图.md            # 14 项现代 LLM API 能力与 7 步推荐学习顺序
├── Agent开发路线图.md           # Phase 0 – Phase 11 渐进式 Agent 实战路线图
├── Agent开发环境及资源.md       # 全栈开发环境、技术栈、调试与部署资源清单
├── scripts/
│   ├── dev-server.mjs           # 零依赖本地预览服务器
│   ├── verify-site.mjs          # 本地 CI（资源、JS 语法、多页 SEO/GEO/JSON-LD 校验）
│   ├── deploy-cf.mjs            # Cloudflare Pages 部署脚本
│   └── submit-indexnow.mjs      # IndexNow 主动索引提交脚本
└── guide/                       # 交互式 HTML 开发指引（零 CDN 依赖，离线可用）
    ├── index.html               # 主入口页面（浅/深色切换、搜索、可见 FAQ、进度持久化）
    ├── protocols/index.html     # 四大协议对比静态专题页（含 ACP 双协议消歧）
    ├── roadmap/index.html       # Phase 0–11 路线图与 14 项 LLM API 静态专题页
    ├── en/index.html            # 英文摘要与实体消歧页
    ├── llms.txt & llms-full.txt # AI / GEO 知识摘要入口
    ├── og-cover.png             # 1200×630 PNG 社交分享图
    ├── styles/                  # 设计令牌与响应式布局
    ├── data/                    # 14 项能力、Phase 0–11、场景与协议数据模块
    └── js/                      # Agent Loop 模拟器、全站搜索与主逻辑
```

## 12 阶段递进路线（Phase 0 – Phase 11）

| 阶段组 | 包含 Agent | 核心掌握能力 |
|---|---|---|
| **基础与工具（Phase 0–3）** | Chat / Resume / Weather / Travel Agent | 多轮对话、SSE Streaming、JSON Schema、Batch、Function / Tool Calling 循环 |
| **知识与多模态（Phase 4–8）** | Knowledge / Vision / Image / Meeting / Document Agent | PostgreSQL + pgvector RAG、Rerank、Vision、Image Gen、Audio (STT/TTS)、File API |
| **协议与自主智能体（Phase 9–11）** | Developer / Coding / Autonomous Agent | MCP Server 联动、Plan-Execute-Verify 沙箱 Runtime、Memory + Planning + HITL |

## 智能体协议专题

- **MCP（Model Context Protocol）**：单个 Agent ↔ 本地工具 / 数据库 / 文件系统
- **A2A（Agent2Agent Protocol）**：跨框架、跨企业的有状态 Task 协作与 Agent Card 发现
- **ACP（双协议辨析）**：明确区分 **Agent Client Protocol**（IDE ↔ Coding Agent，`stdio` JSON-RPC）与 **Agent Communication Protocol**（多框架 REST `/runs` 通信）
- **ANP（Agent Network Protocol）**：面向开放互联网的 W3C DID（`did:wba`）身份认证与元协议动态协商

## 推荐技术栈

- **Runtime & 包管理**：Node.js (LTS) + `pnpm` + TypeScript
- **后端与校验**：Fastify / Express / NestJS + 原生 `fetch` + Zod
- **数据与向量层**：PostgreSQL + `pgvector` + Drizzle ORM / Prisma + Redis
- **开发原则**：先原生 API 吃透消息协议与 `while` 工具循环，再按复杂度平滑迁移至 LangGraph / Mastra / OpenAI Agents SDK 等框架

## 授权 / License

- **中文说明**：本仓库采用双许可协议——**源代码**（`scripts/`、脚手架与代码示例等）采用 [MIT License](./LICENSE)；**文档与手册内容**（`guide/`、`guide/data/` 中的教学文本、专题子页文案及 Markdown 指南）采用 [CC BY 4.0](./LICENSE-DOCS)（Creative Commons Attribution 4.0 International）。转载、节选或引用文档内容时，请署名 **RawLoop（mggstack）** 并附原文链接 [https://rawloop.pages.dev/](https://rawloop.pages.dev/)。
- **English**: This repository is dual-licensed: **source code** (`scripts/`, code templates, and examples) is licensed under the [MIT License](./LICENSE); **documentation and handbook prose** (`guide/`, educational text in `guide/data/`, static subpages, and Markdown guides) is licensed under [CC BY 4.0](./LICENSE-DOCS). When reproducing or citing documentation content, please attribute **RawLoop (mggstack)** and link back to [https://rawloop.pages.dev/](https://rawloop.pages.dev/).
