window.AGENT_GUIDE = window.AGENT_GUIDE || {};

window.AGENT_GUIDE.protocols = [
  {
    id: 'protocol-a2a',
    num: '7',
    codeName: 'A2A',
    title: '7. A2A（Agent2Agent Protocol）— 跨框架与跨企业的智能体协作协议',
    tagline: '横向连接独立智能体：由 Google 发起并交由 Linux Foundation（AAIF）托管的开放协作标准',
    badges: ['Linux Foundation / AAIF', 'JSON-RPC 2.0 / SSE / gRPC', 'Agent Card', 'Stateful Task'],
    principle: '如果说 MCP 是“纵向”连接单个 Agent 与本地工具/数据，那么 A2A 就是“横向”连接不同框架、不同团队甚至不同企业的独立 Agent。A2A 将协作抽象为“能力发现（Agent Card）→ 委托有状态任务（Task）→ 多模态消息/产物交换（Message & Parts / Artifacts）”，在不暴露各 Agent 内部 Prompt、记忆与私有工具的前提下实现安全协作。',
    flow: ['GET /.well-known/agent-card.json', '校验 OAuth2 / 鉴权与技能', 'JSON-RPC tasks/sendSubscribe', '状态流转 submitted→working→input-required', '返回 Artifacts 完成交付'],
    highlights: [
      { label: 'Agent Card（名片发现）', text: '服务端在 /.well-known/agent-card.json 暴露名称、URL、能力开关（streaming / pushNotifications）、skills 列表与认证方式。' },
      { label: '有状态 Task 生命周期', text: '区别于无状态 HTTP 请求，A2A Task 原生支持 submitted、working、input-required（人工/跨 Agent 补充输入）、completed、failed、canceled。' },
      { label: '与 MCP 互补而非替代', text: '典型企业架构：Agent 内部通过 MCP 查数据库/调本地工具，对外通过 A2A 把跨部门或跨公司子任务委派给远端专家 Agent。' }
    ],
    steps: [
      '在 AgentForge Lab 的 apps/api 新增 GET /.well-known/agent-card.json，声明 Travel / Knowledge 等对外技能与鉴权要求。',
      '新增 POST /a2a JSON-RPC 2.0 入口，支持 tasks/send（同步）、tasks/sendSubscribe（SSE 流式进度）与 tasks/cancel。',
      '在 Phase 11 Autonomous Agent 中实现 A2A Client：先拉取远端 Agent Card，再把子任务路由给外部 A2A Server 并监听状态流。'
    ],
    codeTitle: 'agents/protocols/a2a-server.ts — Agent Card 发布与 JSON-RPC Task 委派',
    code: `// 1. 发布标准 Agent Card: GET /.well-known/agent-card.json
export const agentCard = {
  name: 'AgentForgeKnowledgeAgent',
  description: '企业私有知识库 RAG 问答与引用核查专家',
  url: 'https://agent.example.com/a2a',
  version: '1.0.0',
  capabilities: { streaming: true, pushNotifications: false },
  skills: [{ id: 'rag_qa', name: 'Knowledge QA', description: '基于 pgvector 回答并附原文引用' }],
  authentication: { schemes: ['Bearer'] }
};

// 2. A2A Client 通过 JSON-RPC 2.0 委派任务
export async function delegateA2ATask(endpoint: string, taskId: string, text: string) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: \`Bearer \${process.env.A2A_TOKEN}\` },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: taskId,
      method: 'tasks/send',
      params: { id: taskId, message: { role: 'user', parts: [{ type: 'text', text }] } }
    })
  });
  return res.json(); // { result: { id, status: { state: 'completed' }, artifacts: [...] } }
}`,
    scenarios: ['跨部门/跨公司供应链协同（采购 Agent ↔ 供应商库存/物流 Agent）', '异构框架互通（LangGraph 总控 Agent 委派子任务给 CrewAI / Mastra 专家 Agent）', '长周期异步审批流（Task 进入 input-required 暂停等待人工确认后恢复）'],
    pitfalls: ['A2A 跨信任边界调用必须严格实施鉴权（OAuth2/mTLS）与租户隔离，不能把内部 MCP 写权限直接裸露在公网 A2A 技能中。']
  },
  {
    id: 'protocol-acp',
    num: '8',
    codeName: 'ACP',
    title: '8. ACP（Agent Client Protocol & Agent Communication Protocol）— 辨析同名双协议',
    tagline: '工程实践必知：业内存在两个同名 ACP，分别解决“IDE↔编码智能体”与“多框架 REST 通信”',
    badges: ['Agent Client Protocol (IDE↔Agent)', 'Agent Communication Protocol (REST)', 'JSON-RPC stdio', 'LSP for Agents'],
    principle: '在 AI Agent 协议生态中，ACP 存在明显的同名碰撞，开发者必须先按场景区分：① Agent Client Protocol（Zed / JetBrains 等推动，类似“AI 时代的 LSP”），用本地 stdio JSON-RPC 标准化编辑器与 Coding Agent 的交互；② Agent Communication Protocol（IBM / BeeAI 推动），用标准 RESTful HTTP + 异步 Run 抽象实现异构多智能体通信（后续已向 A2A 生态靠拢整合）。',
    flow: ['场景 A：IDE 启动 agy acp / coding-agent 子进程', 'stdio JSON-RPC 交换 session/prompt & diff', '场景 B：Client POST /runs (REST HTTP)', 'Broker / Registry 发现并异步调度 Agent', '流式 SSE 返回状态与最终产物'],
    highlights: [
      { label: 'ACP-1：Agent Client Protocol（IDE 生态）', text: '把 Coding Agent 解耦为标准本地子进程（JSON-RPC over stdio），让 Zed、JetBrains、Neovim 等编辑器无需为每个 Agent 写定制插件即可复用工作区读写、终端与审批 UI。' },
      { label: 'ACP-2：Agent Communication Protocol（REST 多智能体）', text: '基于纯 HTTP REST（GET /agents、POST /runs），无需强绑定特定 SDK，支持同步、异步与 SSE 流式运行，降低不同语言/框架 Agent 间的接入成本。' },
      { label: '何时选哪种 ACP？', text: '做编辑器插件或想把 Phase 10 Coding Agent 接入 Zed/JetBrains 选 Agent Client Protocol；做轻量级 REST 微服务式多 Agent 编排选 Agent Communication Protocol（或直接对齐 A2A）。' }
    ],
    steps: [
      '为 Phase 10 Coding Agent 增加 --acp 启动模式，在 stdin/stdout 实现 JSON-RPC（initialize、session/new、session/prompt、工具权限回调）。',
      '参考 REST 模式在 apps/api 暴露 GET /agents 与 POST /runs，将每个 Agent 包装成标准无侵入 HTTP 服务。',
      '在本地编辑器（如 Zed / JetBrains）配置自定义 ACP Agent 命令，直接验证工作区文件读写与流式思考渲染。'
    ],
    codeTitle: 'agents/protocols/acp-stdio.ts — Agent Client Protocol (stdio JSON-RPC) 最小骨架',
    code: `import readline from 'node:readline';

// 将 Phase 10 Coding Agent 暴露为标准 ACP (Agent Client Protocol) stdio 服务
const rl = readline.createInterface({ input: process.stdin });
const send = (obj: unknown) => process.stdout.write(JSON.stringify(obj) + '\\n');

rl.on('line', async (line) => {
  const req = JSON.parse(line);
  if (req.method === 'initialize') {
    return send({ jsonrpc: '2.0', id: req.id, result: { protocolVersion: 1, agentCapabilities: { loadSession: true } } });
  }
  if (req.method === 'session/prompt') {
    send({ jsonrpc: '2.0', method: 'session/update', params: { sessionId: req.params.sessionId, text: '正在分析代码...' } });
    const summary = await runCodingAgent(req.params.prompt);
    return send({ jsonrpc: '2.0', id: req.id, result: { stopReason: 'end_turn', summary } });
  }
});`,
    scenarios: ['将自研 Coding Agent 零改造接入 Zed / JetBrains / VS Code 等多种 IDE（Agent Client Protocol）', '多语言团队（Python + Node.js + Go）通过标准 REST /runs 接口解耦协作（Agent Communication Protocol）', '统一企业内部桌面客户端与多款 CLI Coding Agent 的会话管理与权限审批体验'],
    pitfalls: ['在 stdio 模式的 Agent Client Protocol 中，严禁向 stdout 打印 console.log 调试日志（会污染 JSON-RPC 帧导致编辑器断开），所有日志必须输出到 stderr。']
  },
  {
    id: 'protocol-anp',
    num: '9',
    codeName: 'ANP',
    title: '9. ANP（Agent Network Protocol）— 面向开放互联网的去中心化智能体网络',
    tagline: '愿景定位为“Agentic Web 时代的 HTTP”：基于 W3C DID 与元协议协商的 P2P 智能体互联',
    badges: ['W3C DID (did:wba)', 'Meta-Protocol 动态协商', 'JSON-LD / ADP', 'P2P 去中心化'],
    principle: '传统互联网为人类浏览器设计，而 ANP 旨在构建无中心平台的开放智能体网络（Agentic Web）。它复用现有 DNS/HTTPS 基础设施，定义了清晰的三层架构：① 身份与加密通信层（基于 W3C DID 与 did:wba 跨平台验签加密，无需区块链）；② 元协议层（两个陌生 Agent 动态协商通信格式与接口）；③ 应用协议层（通过 JSON-LD 与 .well-known/agent-descriptions 语义化描述能力）。',
    flow: ['解析对方 did:wba 获取 DID 文档', '基于公钥完成跨平台身份验签与加密', '拉取 .well-known/agent-descriptions', '元协议层动态协商交互规范', '执行 P2P 开放网络业务协作'],
    highlights: [
      { label: 'Layer 1 · W3C DID（did:wba）身份层', text: '把 Agent 身份直接映射到标准 HTTPS 域名的 DID 文档（如 did:wba:example.com:agents:travel），解决跨平台可信认证且不依赖专有账号体系。' },
      { label: 'Layer 2 · Meta-Protocol（元协议层）', text: '当两个从未提前对接过的 Agent 相遇时，可先通过元协议交换需求与约束，由 LLM 动态协商出本次交互的数据结构与流程，突破静态 API 僵化限制。' },
      { label: 'Layer 3 · 应用层（ADP + JSON-LD）', text: '使用 Schema.org 等语义网本体描述 Agent 能力与接口，既支持主动拉取 /.well-known/agent-descriptions，也支持搜索引擎式被动发现。' }
    ],
    steps: [
      '为 AgentForge Lab 生成一对 Ed25519/Secp256k1 密钥，在 /.well-known/did.json 托管符合 W3C DID 规范的 did:wba 文档。',
      '发布 /.well-known/agent-descriptions（JSON-LD 格式），用结构化语义声明本 Agent 支持的服务与元协议端点。',
      '编写最小签名验证中间件与元协议握手接口，体验陌生 Agent 间“验签 → 协商 Schema → 正式调用”的 P2P 流程。'
    ],
    codeTitle: 'agents/protocols/anp-did.json — did:wba 身份文档与能力描述示例',
    code: `// GET https://agent.example.com/.well-known/did.json (W3C DID / did:wba)
{
  "@context": ["https://www.w3.org/ns/did/v1"],
  "id": "did:wba:agent.example.com",
  "verificationMethod": [{
    "id": "did:wba:agent.example.com#key-1",
    "type": "JsonWebKey2020",
    "controller": "did:wba:agent.example.com",
    "publicKeyJwk": { "kty": "OKP", "crv": "Ed25519", "x": "<base64url-public-key>" }
  }],
  "authentication": ["did:wba:agent.example.com#key-1"],
  "service": [{
    "id": "did:wba:agent.example.com#adp",
    "type": "AgentDescription",
    "serviceEndpoint": "https://agent.example.com/.well-known/agent-descriptions"
  }]
}`,
    scenarios: ['开放互联网跨平台个人助理互联（个人行程 Agent 直接与陌生酒店/餐厅 Agent 谈判预订）', '去中心化跨组织 B2B 撮合与数字服务市场（无需统一中心化平台账号）', '前沿探索：让具备自主推理能力的 Agent 像访问网页一样发现并调用全网 Agent 服务'],
    pitfalls: ['元协议动态协商虽然灵活，但会引入额外 LLM 协商轮次、不确定性与提示词注入面；高频确定性内部业务仍建议优先 MCP + A2A，动态协商结果应缓存固化为版本化 Schema。']
  }
];

window.AGENT_GUIDE.protocolMatrix = {
  caption: '现代 AI Agent 四大核心协议分层对比（互补协同，而非零和替代）',
  headers: ['协议', '核心连接关系', '典型类比', '传输与发现机制', '最适用场景'],
  rows: [
    ['MCP (Model Context Protocol)', '单个 Agent ↔ 工具 / 数据库 / 文件', 'AI 的 USB-C 接口', 'JSON-RPC 2.0 (stdio / Streamable HTTP)，listTools 动态发现', '本地或企业内工具接入（Filesystem / GitHub / DB / Browser）'],
    ['A2A (Agent2Agent)', 'Agent ↔ Agent（跨团队/跨企业）', '跨组织智能体协作总线', 'JSON-RPC 2.0 / HTTP / SSE / gRPC，/.well-known/agent-card.json', '异构框架协作、长周期有状态 Task 委派与企业级 B2B 协同'],
    ['ACP (Client / Comm)', 'IDE ↔ Coding Agent 或 REST 多 Agent', 'AI 时代的 LSP / 轻量 REST 网关', 'Client 版：stdio JSON-RPC；Comm 版：RESTful HTTP (/runs)', '编辑器无缝接入多种 Coding Agent，或轻量 REST 多智能体集成'],
    ['ANP (Agent Network Protocol)', '开放互联网 P2P Agent ↔ Agent', 'Agentic Web 时代的 HTTP', 'W3C DID (did:wba) + 元协议动态协商 + JSON-LD ADP', '无中心平台的开放智能体网络发现、跨平台可信认证与自由协商']
  ]
};
