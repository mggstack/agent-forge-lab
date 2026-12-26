window.AGENT_GUIDE = window.AGENT_GUIDE || {};

window.AGENT_GUIDE.scenarios = [
  { title: '企业知识助手与智能客服', phases: ['Phase 0', 'Phase 4', 'Phase 8'], pain: '内部制度/产品手册分散、客服回答口径不一', kpi: '首答命中率、引用准确率、幻觉拒答率' },
  { title: 'HR 简历解析与工单结构化', phases: ['Phase 1', 'Phase 5', 'Phase 8'], pain: 'PDF/图片简历与非标工单依赖人工录入', kpi: '字段抽取 F1、Schema 校验通过率、单份成本' },
  { title: '差旅规划与复杂导购编排', phases: ['Phase 2', 'Phase 3'], pain: '多约束查询（预算/时间/库存）需跨多个 API 比价', kpi: '任务完成率、工具调用次数、端到端 P95 延迟' },
  { title: '工业视觉质检与 UI 审阅', phases: ['Phase 1', 'Phase 5'], pain: '人工巡检图片/页面截图耗时长且标准不统一', kpi: '缺陷召回率、误报率、单图推理成本' },
  { title: '营销物料与多模态内容生产', phases: ['Phase 5', 'Phase 6'], pain: '创意出图风格漂移、人工反复改稿成本高', kpi: '一次过稿率、品牌风格一致性、素材归档率' },
  { title: '智能会议纪要与语音助理', phases: ['Phase 1', 'Phase 7'], pain: '长会议信息沉淀慢、待办事项易遗漏', kpi: '转写字错率 WER、Action Item 召回率' },
  { title: '研发提效 MCP Copilot', phases: ['Phase 4', 'Phase 9'], pain: '排查线上问题需在 GitHub/DB/日志/文档间频繁切换', kpi: '平均定位耗时 MTTR、只读安全合规率' },
  { title: '自主软件工程与运维值守', phases: ['Phase 9', 'Phase 10', 'Phase 11'], pain: '重复性 Bug 修复、单测补齐与例行巡检占用人力', kpi: '测试通过率、人工介入率、单任务 Token 预算' }
];

window.AGENT_GUIDE.archTable = {
  caption: '不同复杂度任务对应的 AI 架构选型对照（优先选择能满足需求的最简单架构）',
  headers: ['架构形态', '典型场景', '可控性', '延迟与成本', '推荐实现方式'],
  rows: [
    ['Single LLM Call', '文案改写、翻译、简单摘要、单步分类', '高', '最低（1 次调用）', '原生 Chat / Structured Output API'],
    ['Fixed Workflow（固定流水线）', '简历解析入库、会议 STT→纪要→TTS、固定审批流', '很高（确定性步骤）', '低–中（可预测）', '原生 TypeScript 函数编排 / 队列'],
    ['Tool-Use / ReAct Agent', '天气/差旅查询、企业 RAG 问答、研发 MCP Copilot', '中（受 Tool Schema 与步数限制）', '中（2–6 轮调用）', '原生 while Tool Loop（Phase 3/9）'],
    ['Autonomous / Multi-Agent', '跨文件代码修复、长期目标拆解、跨系统自动化', '较低（需沙箱+审批+Eval）', '高（多轮思考与反思）', 'Agent Runtime + LangGraph / Mastra / Agents SDK']
  ]
};

window.AGENT_GUIDE.frameworks = [
  { name: '先坚持原生 API（Phase 0–9 推荐）', desc: '直接用 fetch / 官方 SDK 写 messages 与 while tool loop。零黑盒抽象，能彻底看懂 token、SSE 分包、tool_call_id 匹配与错误重试。' },
  { name: 'LangGraph（复杂有向图状态机）', desc: '当业务出现复杂分支循环、持久化 Checkpoint、人工审批暂停/恢复（HITL）与时间旅行调试时引入。' },
  { name: 'Mastra（TypeScript 全栈优先）', desc: '与本指南 Node.js + TypeScript + Fastify/PostgreSQL 栈天然契合，提供 Workflow、Memory、RAG 与 Eval 一体化能力。' },
  { name: 'OpenAI Agents SDK / AutoGen / CrewAI', desc: '需要轻量多 Agent 交接（Handoffs）选 Agents SDK；探索多角色协作讨论与分工流水线时可体验 AutoGen / CrewAI。' }
];

window.AGENT_GUIDE.pillars = [
  { title: '1. 上下文与成本治理', desc: '为每次运行设 Token 预算与最大步数；高频系统提示词利用 Prompt Caching；离线批量任务切 Batch API 降本 50%。' },
  { title: '2. 安全与权限护栏', desc: '命令执行放隔离沙箱；MCP 工具按最小权限只读优先；写库/发外链/删文件强制 Human-in-the-loop 审批；防御间接 Prompt Injection。' },
  { title: '3. 全链路可观测性（Trace）', desc: '记录每步 Prompt 版本、模型耗时、Tool 入参/返回与 Token 账单，定位慢节点与死循环一目了然。' },
  { title: '4. 自动化评测（Eval）', desc: '沉淀 30–100 条真实黄金用例（含边界与拒答题），每次改 Prompt、切模型或调切片策略都自动跑回归评分。' },
  { title: '5. 生产部署与存储演进', desc: '文件从 Local Storage 切 S3 兼容存储；会话与任务状态上 Redis + PostgreSQL/pgvector；服务托管至 Railway / Northflank / Render。' }
];

window.AGENT_GUIDE.milestones = [
  { week: 'Week 1 · 基础交互与工具编排（Phase 0–3）', detail: '搭建 agentforge-lab 骨架，跑通 SSE 流式对话、JSON Schema 抽取、Function Calling 与多工具 while 循环，彻底吃透原生 API。' },
  { week: 'Week 2 · 私有知识与视觉多模态（Phase 4–6）', detail: '启动 Docker pgvector，完成混合检索 + Rerank 知识库问答，并打通 Vision 结构化分析与文生图资产落盘。' },
  { week: 'Week 3 · 音视频、长文档与 MCP（Phase 7–9）', detail: '实现会议 STT→纪要→TTS 管线与 File API 长文档分析，随后接入 Filesystem/GitHub/PostgreSQL/Browser MCP Server。' },
  { week: 'Week 4 · 自主智能体与上线交付（Phase 10–11）', detail: '构建带沙箱与熔断的 Coding Agent Runtime，叠加 Redis + pgvector 长期记忆、人工审批与 Eval 评测，部署上线。' }
];

window.AGENT_GUIDE.resources = [
  { title: 'OpenAI 官方文档', url: 'https://platform.openai.com/docs', desc: 'Responses / Chat API、Structured Outputs、Function Calling、Batch、Realtime 与 Agents SDK' },
  { title: 'Anthropic 官方文档', url: 'https://docs.anthropic.com', desc: 'Tool Use 最佳实践、Building Effective Agents 架构指南、Prompt Caching 与 Eval 方法论' },
  { title: 'Google AI / Gemini 文档', url: 'https://ai.google.dev/docs', desc: 'Gemini 多模态、超长上下文、File API、Embedding 与原生函数调用指南' },
  { title: 'MCP 官方协议规范', url: 'https://modelcontextprotocol.io', desc: 'Model Context Protocol 架构规范、TypeScript SDK 与官方参考 Server 列表' },
  { title: 'LangGraph 官方文档', url: 'https://langchain-ai.github.io/langgraph/', desc: '图状态机编排、Checkpoint 持久化、Human-in-the-loop 与多智能体模式' },
  { title: '调试与部署工具箱', url: 'https://www.usebruno.com', desc: 'API 调试（Bruno / Postman）、数据库（TablePlus / DBeaver）、部署（Railway / Northflank / Render）' }
];
