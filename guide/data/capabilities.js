window.AGENT_GUIDE = window.AGENT_GUIDE || {};

window.AGENT_GUIDE.capabilities = [
  { id: 'chat', name: 'Chat / Text', phase: 0, summary: '多轮消息协议、System Prompt 与上下文窗口管理' },
  { id: 'streaming', name: 'Streaming', phase: 0, summary: 'SSE 增量流式输出，降低首字延迟（TTFT）' },
  { id: 'json', name: 'JSON Output', phase: 1, summary: 'Structured Output + JSON Schema 严格约束输出' },
  { id: 'batch', name: 'Batch', phase: 1, summary: '离线批量任务 API（降本 50%，适合大批量抽取）' },
  { id: 'fn-call', name: 'Function Call', phase: 2, summary: '声明函数 Schema，让模型自主决定何时调用外部函数' },
  { id: 'tool-call', name: 'Tool Calling', phase: 3, summary: '多工具并行/串行编排与 while 状态循环' },
  { id: 'embedding', name: 'Embedding', phase: 4, summary: '文本向量化与 pgvector 语义相似度检索' },
  { id: 'rerank', name: 'Rerank', phase: 4, summary: '粗排召回后交叉编码精排，提升 RAG 命中率' },
  { id: 'vision', name: 'Vision', phase: 5, summary: '多模态图像理解、OCR 与视觉结构化质检' },
  { id: 'image-gen', name: 'Image Gen', phase: 6, summary: '文生图提示词改写、资产生成与对象存储归档' },
  { id: 'audio', name: 'Audio (STT/TTS)', phase: 7, summary: '会议语音转写、纪要抽取与自然语音播报' },
  { id: 'file-api', name: 'File API', phase: 8, summary: '大文件上传生命周期管理与长文档引用问答' },
  { id: 'mcp', name: 'MCP', phase: 9, summary: 'Model Context Protocol 标准化接入外部开发工具' },
  { id: 'agents', name: 'Agents', phase: 10, summary: 'Plan-Execute-Verify 运行时与记忆/规划自主闭环' }
];

window.AGENT_GUIDE.learningOrder = [
  { step: 1, title: 'Chat / Responses API', desc: '先跑通标准对话与消息角色（system/user/assistant）', phase: 0 },
  { step: 2, title: 'Structured Output（JSON Schema）', desc: '让非确定性自然语言变成可校验的强类型 JSON', phase: 1 },
  { step: 3, title: 'Function Calling / Tool Calling', desc: '打通“模型决策 → 本地执行 → 结果回注”核心闭环', phase: 2 },
  { step: 4, title: 'Streaming', desc: '用 SSE 实时推送 token 与工具状态，优化交互体验', phase: 0 },
  { step: 5, title: 'Embedding + RAG', desc: '接入 PostgreSQL + pgvector，解决私有知识与幻觉问题', phase: 4 },
  { step: 6, title: 'MCP（Model Context Protocol）', desc: '用标准协议热插拔 Filesystem/GitHub/DB/Browser', phase: 9 },
  { step: 7, title: 'Agent（多步规划与工具编排）', desc: '组合 Memory + Planning + Runtime 构建自主智能体', phase: 10 }
];

window.AGENT_GUIDE.techStack = [
  { group: '1. 开发环境', items: ['OS: macOS（推荐）/ Linux / Windows WSL2', 'Runtime: Node.js (LTS) + pnpm', 'IDE: Cursor / VS Code', 'VCS: Git + GitHub'] },
  { group: '2. LLM Provider（至少 1 个）', items: ['OpenAI / Gemini / Claude', 'Qwen / DeepSeek（支持 Function Calling）', '准备对应 API Key（统一 OpenAI 兼容或原生 SDK）'] },
  { group: '3. 后端与 HTTP', items: ['Backend: Fastify（推荐）/ Express / NestJS', 'HTTP Client: 原生 fetch（推荐）/ Axios', 'Schema 校验: Zod + JSON Schema'] },
  { group: '4. 数据库与向量存储', items: ['关系库: PostgreSQL + Drizzle ORM（或 Prisma）', '向量库: pgvector（推荐一体化）/ Chroma / Milvus / Pinecone', '缓存与短期记忆: Redis（Phase 10–11）'] },
  { group: '5. Embedding 与文件存储', items: ['Embedding: OpenAI / Gemini / Qwen Embedding / BGE', '开发存储: Local Storage', '生产存储: S3 Compatible Storage（R2 / MinIO / S3）'] },
  { group: '6. MCP / 调试 / 部署', items: ['MCP Server: Filesystem / GitHub / Browser / PostgreSQL', '调试: Bruno / Postman + TablePlus / DBeaver', '部署: Railway / Northflank / Render'] }
];

window.AGENT_GUIDE.envChecklist = [
  { id: 'node', label: 'Node.js LTS 与 pnpm 已安装（node -v && pnpm -v）' },
  { id: 'key', label: '已准备至少 1 个支持 Function Calling 的 LLM API Key' },
  { id: 'docker', label: '本地 PostgreSQL + pgvector（推荐 Docker）可正常连接' },
  { id: 'redis', label: 'Redis 实例已就绪（供后期 Session / Memory 使用）' },
  { id: 'tools', label: '调试工具已备齐（Bruno/Postman、TablePlus/DBeaver）' },
  { id: 'mcp', label: '了解 MCP Client/Server 基本概念，已准备 Node/Docker 运行 MCP' }
];

window.AGENT_GUIDE.starterTemplates = [
  {
    title: '统一项目目录骨架（agentforge-lab/）',
    lang: 'text',
    code: `agentforge-lab/
├── pnpm-workspace.yaml
├── docker-compose.yml          # PostgreSQL (pgvector) + Redis
├── .env.example                # LLM_API_KEY / DATABASE_URL / REDIS_URL
├── packages/
│   └── agent-core/             # 随 Phase 0->11 持续演进的统一内核
│       ├── llm-client.ts       # 原生 fetch / SSE 流式封装
│       ├── schema.ts           # JSON Schema 校验与自动重试
│       ├── tool-registry.ts    # Function / Tool / MCP 统一注册表
│       ├── rag-store.ts        # pgvector 混合检索 + Rerank
│       └── runtime.ts          # Plan-Execute-Verify 状态机 + 护栏
├── apps/
│   └── api/                    # Fastify HTTP + SSE 统一入口
└── agents/                     # Phase 0 ~ 11 递进业务模块
    ├── phase-00-chat/
    ├── phase-01-resume/
    ├── ...
    └── phase-11-autonomous/`
  },
  {
    title: 'docker-compose.yml（pgvector + Redis 一键启动）',
    lang: 'yaml',
    code: `services:
  postgres:
    image: pgvector/pgvector:pg16
    ports: ["5432:5432"]
    environment:
      POSTGRES_USER: agent
      POSTGRES_PASSWORD: agent_dev_password
      POSTGRES_DB: agentforge
    volumes:
      - pgdata:/var/lib/postgresql/data
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
volumes:
  pgdata:`
  },
  {
    title: '初始化命令与 .env.example',
    lang: 'bash',
    code: `# 1. 启动基础设施
docker compose up -d

# 2. 初始化 pnpm monorepo
pnpm init && pnpm add -D typescript tsx @types/node
pnpm add fastify zod pg drizzle-orm ioredis

# .env.example
LLM_BASE_URL="https://api.openai.com/v1"
LLM_API_KEY="sk-..."
LLM_MODEL="gpt-4.1-mini"
DATABASE_URL="postgres://agent:agent_dev_password@localhost:5432/agentforge"
REDIS_URL="redis://localhost:6379"`
  }
];
