window.AGENT_GUIDE = window.AGENT_GUIDE || {};
window.AGENT_GUIDE.phasesAgentic = [
  {
    phase: 9,
    group: 'agentic',
    name: 'Developer Agent',
    subtitle: '接入 MCP Server 实现研发工具标准化联动',
    desc: '接入 MCP Server，调用开发工具完成自动化任务。',
    apis: ['MCP', 'Tool Calling'],
    resources: ['MCP Server'],
    principle: 'MCP（Model Context Protocol）是 AI 时代的“USB-C 接口”：通过标准 JSON-RPC（stdio / Streamable HTTP）解耦 Agent 与外部工具。你的 Agent 只需实现一个 MCP Client，就能动态发现并调用 Filesystem、GitHub、Browser、PostgreSQL 等任意 MCP Server 暴露的 Tools 与 Resources。',
    flow: ['启动/连接 MCP Server', 'listTools() 动态拉取工具清单', '注入 LLM tools[]', '模型决策调用 → client.callTool()', '跨工具完成 PR/DB/浏览器自动化'],
    steps: [
      '集成 @modelcontextprotocol/sdk，在 agent-core/tool-registry.ts 增加 MCP 动态适配器。',
      '依次接入 4 个推荐 MCP Server：Filesystem、GitHub、PostgreSQL（只读）、Browser。',
      '为写操作类 MCP Tool 增加权限白名单与人工确认钩子（Human-in-the-loop）。'
    ],
    codeTitle: 'agents/phase-09-developer/mcp-bridge.ts — MCP Client 动态桥接',
    code: `import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export async function connectMcpServer(command: string, args: string[]) {
  const client = new Client({ name: 'agentforge-dev', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command, args }));
  const { tools } = await client.listTools();
  return {
    tools,
    call: (name: string, input: Record<string, unknown>) => client.callTool({ name, arguments: input })
  };
}`,
    dod: ['无需硬编码工具定义即可热插拔任意 MCP Server', '能跨 GitHub + Filesystem 自动拉取 Issue、定位代码并起草修复说明', '敏感写工具必须经二次确认'],
    pitfalls: ['同时挂载 50+ 个 MCP 工具会严重稀释模型注意力并消耗大量输入 token；务必按任务场景动态过滤暴露的工具子集。']
  },
  {
    phase: 10,
    group: 'agentic',
    name: 'Coding Agent',
    subtitle: '自主规划、编码、测试与反思修复 Runtime',
    desc: '自主规划、编码、调试与迭代，掌握 Agent Runtime。',
    apis: ['Agents', 'Tool Calling', 'MCP'],
    resources: ['Agent Runtime'],
    principle: 'Coding Agent 的核心在于“可验证的闭环 Runtime”：把任务拆解为 Plan → 读代码定位上下文 → 施加最小化 Patch/编辑 → 在隔离沙箱中执行测试/类型检查 → 读取 stderr 自我反思并迭代，同时通过上下文压缩防止长会话溢出。',
    flow: ['分析需求并制定 Plan', '检索/读取相关文件', '执行代码修改（小步 Patch）', '沙箱运行单测/Lint', '失败则反思修复，通过则交付 Diff'],
    steps: [
      '为 Agent Runtime 暴露最小原子工具集：list_files、read_file、edit_file、run_test（受目录与超时沙箱限制）。',
      '加入循环保护：最大步数、连续相同报错熔断（maxSameError=2）、自动上下文摘要压缩（Compaction）。',
      '记录完整 Trajectory（每步思考、修改文件、测试输出），支持失败回滚到 Git 检查点。'
    ],
    codeTitle: 'agents/phase-10-coding/runtime.ts — Plan-Execute-Verify 闭环骨架',
    code: `export async function runCodingAgent(goal: string, maxTurns = 12) {
  const state = { goal, turn: 0, consecutiveErrors: 0, history: [] as any[] };
  while (state.turn++ < maxTurns) {
    const action = await decideNextAction(state);
    if (action.type === 'finish') return action.summary;
    const obs = await executeSandboxedTool(action.tool, action.args);
    state.consecutiveErrors = obs.ok ? 0 : state.consecutiveErrors + 1;
    state.history.push({ action, obs });
    if (state.consecutiveErrors >= 3) throw new Error('Circuit breaker: repeated tool failures');
    if (estimateTokens(state.history) > 40000) state.history = await compactHistory(state.history);
  }
  throw new Error('Max turns reached without passing verification');
}`,
    dod: ['给定真实 Bug 仓库能自主定位、修复并跑通单元测试', '连续报错触发熔断而非无限烧 token', '所有命令执行受沙箱与超时约束'],
    pitfalls: ['切忌让 Coding Agent 每次用整文件覆写修改大文件——优先局部 diff/edit，既省输出 token 又大幅降低误删代码和断流风险。']
  },
  {
    phase: 11,
    group: 'agentic',
    name: 'Autonomous Agent',
    subtitle: '融合 Memory、Planning、RAG 与 MCP 的完整智能体',
    desc: '集成 Memory、Planning、Tool、RAG、MCP 等能力，构建完整 AI Agent。',
    apis: ['Agents', 'MCP', 'Embedding', 'Tool Calling'],
    resources: ['Memory', 'Planning', 'RAG', 'MCP'],
    principle: '将 Phase 0–10 全部能力汇聚到统一内核：Working Memory（当前任务状态，Redis）+ Episodic/Semantic Memory（跨会话用户偏好与经验，pgvector）+ 动态任务分解 Planner + 多模态/RAG/MCP 统一工具总线 + 审批护栏与子任务委派。',
    flow: ['长期目标拆解（Task Graph）', '检索长期记忆 + RAG 知识', '调度专用子 Agent / MCP 工具', '关键节点人工审批（HITL）', '反思复盘并沉淀长期记忆'],
    steps: [
      '搭建三层记忆：Redis 存活跃任务状态与 Checkpoint，PostgreSQL + pgvector 存长期语义记忆与经验库。',
      '实现 Planner + Executor 分层：高层拆解子任务清单并追踪完成状态，底层按子任务路由到 Phase 0–10 专用模块。',
      '建立生产级安全与评测闭环：工具权限分级、人工审批暂停/恢复（Checkpoint Resume）、自动化 Eval 回归测试集。'
    ],
    codeTitle: 'agents/phase-11-autonomous/orchestrator.ts — 记忆+规划+审批总控',
    code: `export async function runAutonomousGoal(userId: string, goal: string) {
  const memories = await recallLongTermMemory(userId, goal);
  const plan = await createTaskPlan(goal, memories); // Structured Output 任务树
  for (const task of plan.tasks) {
    if (task.requiresApproval && !(await requestHumanApproval(task))) {
      await saveCheckpoint(userId, plan, task.id);
      return { status: 'paused_for_approval', taskId: task.id };
    }
    task.result = await dispatchToCapabilityModule(task, { rag: true, mcp: true });
    await saveCheckpoint(userId, plan, task.id);
  }
  await consolidateMemory(userId, goal, plan);
  return { status: 'completed', plan };
}`,
    dod: ['支持跨会话记住用户偏好并在新任务中自动复用', '支持长任务中断后从 Redis/PG Checkpoint 恢复', '端到端整合至少 RAG + MCP + Structured Output 完成复合目标'],
    pitfalls: ['“全自主”不等于“零约束”：所有高风险外部写操作（发邮件、改生产库、合并代码）必须走显式审批门控与审计日志。']
  }
];
