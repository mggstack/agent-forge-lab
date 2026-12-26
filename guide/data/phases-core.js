window.AGENT_GUIDE = window.AGENT_GUIDE || {};
window.AGENT_GUIDE.phasesCore = [
  {
    phase: 0,
    group: 'core',
    name: 'Chat Agent',
    subtitle: '多轮对话与 SSE 流式输出',
    desc: '实现多轮对话与流式输出，掌握 LLM 基础交互。',
    apis: ['Chat/Text', 'Streaming'],
    resources: ['LLM API'],
    principle: 'LLM 本身是无状态的，所谓“多轮记忆”是每次请求把历史 messages 数组重新传给模型；Streaming 通过 HTTP SSE（text/event-stream）逐块吐出 delta token，大幅降低用户感知的首字延迟。',
    flow: ['用户输入', '拼接 System + 历史消息窗口', 'POST /chat/completions (stream:true)', '解析 SSE data: chunk', '增量推送前端并落库'],
    steps: [
      '在 packages/agent-core/llm-client.ts 中用原生 fetch 封装流式请求与 AbortSignal 超时取消。',
      '实现按 token 预算裁剪的滑动窗口记忆（保留 system prompt + 最近 N 轮）。',
      '在 apps/api 新增 POST /api/chat 路由，以 SSE 格式把增量文本与 usage 推给前端。'
    ],
    codeTitle: 'packages/agent-core/llm-client.ts — 原生 fetch SSE 流式读取',
    code: `export async function* streamChat(messages: { role: string; content: string }[]) {
  const res = await fetch(\`\${process.env.LLM_BASE_URL}/chat/completions\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: \`Bearer \${process.env.LLM_API_KEY}\`,
    },
    body: JSON.stringify({ model: process.env.LLM_MODEL, messages, stream: true }),
  });
  if (!res.ok || !res.body) throw new Error(\`LLM HTTP \${res.status}\`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    for (const line of buf.split('\\n')) {
      if (!line.startsWith('data: ') || line.includes('[DONE]')) continue;
      const delta = JSON.parse(line.slice(6)).choices?.[0]?.delta?.content;
      if (delta) yield delta;
    }
    buf = buf.slice(buf.lastIndexOf('\\n') + 1);
  }
}`,
    dod: ['多轮追问能准确引用上文实体', '首字输出延迟 < 2s 且支持中途取消', '记录每次请求的 prompt/completion tokens'],
    pitfalls: ['SSE 数据帧可能跨 TCP 分包被截断，必须按行缓存未完整的 buf 残片，不能直接 JSON.parse 单个 chunk。']
  },
  {
    phase: 1,
    group: 'core',
    name: 'Resume Agent',
    subtitle: '结构化简历抽取与 JSON Schema 校验',
    desc: '从自然语言中提取结构化数据，掌握 JSON 输出。',
    apis: ['JSON Output', 'Batch'],
    resources: ['JSON Schema'],
    principle: '通过 response_format（json_schema / strict:true）在采样解码层约束输出语法，并配合服务端 Zod 二次校验与错误自修复重试，将非结构化文本可靠转为可入库的强类型数据；海量离线简历可切换 Batch API 降本 50%。',
    flow: ['原始简历文本', '注入严格 JSON Schema', '模型生成结构化 JSON', 'Zod 强类型校验（失败则带错误重试）', '写入业务表 / 批量导出'],
    steps: [
      '用 Zod 定义 ResumeSchema（姓名、年限、技能数组、经历时间线、置信度字段）。',
      '在 agent-core/schema.ts 封装 callStructured<T>(prompt, schema, maxRetries=2)。',
      '补充批量脚本：将 100 份历史简历打包为 JSONL 提交 Batch API 异步处理。'
    ],
    codeTitle: 'agents/phase-01-resume/extract.ts — 严格 JSON Schema + Zod 护栏',
    code: `import { z } from 'zod';

export const ResumeSchema = z.object({
  name: z.string(),
  yearsOfExp: z.number().min(0),
  skills: z.array(z.string()),
  highlights: z.array(z.string()).max(5),
});

export async function extractResume(rawText: string) {
  const res = await fetch(\`\${process.env.LLM_BASE_URL}/chat/completions\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: \`Bearer \${process.env.LLM_API_KEY}\` },
    body: JSON.stringify({
      model: process.env.LLM_MODEL,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: '提取简历为 JSON，字段: name, yearsOfExp, skills[], highlights[]' },
        { role: 'user', content: rawText }
      ]
    })
  });
  const data = await res.json();
  return ResumeSchema.parse(JSON.parse(data.choices[0].message.content));
}`,
    dod: ['10 份格式混乱的真实简历解析通过率 100%', '缺失字段返回明确 null/空数组而非编造', '批量解析支持幂等重试'],
    pitfalls: ['不要只靠 Prompt 说“请返回 JSON”，否则模型常包裹 ```json 代码块；务必启用 API 级 Structured Output + Zod 校验。']
  },
  {
    phase: 2,
    group: 'core',
    name: 'Weather Agent',
    subtitle: '外部函数调用入门（Function Calling）',
    desc: '调用外部函数获取天气信息，掌握 Function Calling。',
    apis: ['Function Call'],
    resources: ['Function Calling'],
    principle: '模型并不直接访问外部网络！Function Calling 的本质是协议协商：你把函数名、用途和参数 JSON Schema 传给模型；模型返回结构化的 tool_calls；由你的后端执行真实函数，再把 role:"tool" 结果回传给模型总结最终回答。',
    flow: ['用户问天气', '携带 tools[] Schema 请求模型', '模型返回 tool_calls(get_weather)', '后端调用外部天气 API', '回传 tool message → 模型生成最终回答'],
    steps: [
      '定义 get_weather 工具描述符（city、date 参数说明与枚举约束）。',
      '实现本地 executeTool(name, args) 路由，对接公开天气 API（如 Open-Meteo）。',
      '把 assistant(tool_calls) 与 tool(tool_call_id, content) 成对追加到 messages 后发起二次请求。'
    ],
    codeTitle: 'agents/phase-02-weather/agent.ts — 标准两段式 Function Calling',
    code: `const tools = [{
  type: 'function',
  function: {
    name: 'get_weather',
    description: '查询指定城市的实时天气与温度',
    parameters: {
      type: 'object',
      properties: { city: { type: 'string', description: '城市名，如 Shanghai' } },
      required: ['city']
    }
  }
}];

// 1) 首次请求：若 msg.tool_calls 存在则执行本地函数
// 2) 追加 { role: 'tool', tool_call_id: tc.id, content: JSON.stringify(result) }
// 3) 二次请求模型，将结构化天气数据组织为自然语言回复`,
    dod: ['问“上海今天穿什么”会自动触发 get_weather', '问“1+1 等于几”时不误触发工具调用', '工具 API 超时时能优雅返回降级提示'],
    pitfalls: ['回传 tool 结果时必须保留上一轮包含 tool_calls 的 assistant 消息，且 tool_call_id 必须严格一一对应，否则 API 直接 400 报错。']
  },
  {
    phase: 3,
    group: 'core',
    name: 'Travel Agent',
    subtitle: '多工具编排与 ReAct 执行循环',
    desc: '编排多个工具完成旅行规划，掌握 Tool Calling。',
    apis: ['Tool Calling'],
    resources: ['Tool Calling'],
    principle: '从单次函数调用跃迁到真正的 Agent 循环：用 while (step < MAX_STEPS) 驱动“思考 → 并行/串行调用多个工具（航班、酒店、天气、景点）→ 观察结果 → 继续决策”，直到模型不再返回 tool_calls 为止。',
    flow: ['复杂旅行需求', 'while 循环开始', '模型并行发起多 tool_calls', 'Promise.all 并发执行工具', '结果回注上下文 → 汇总行程单'],
    steps: [
      '在 agent-core/tool-registry.ts 注册 4 个工具：search_flights、search_hotels、get_weather、calc_budget。',
      '实现支持并发执行（Promise.allSettled）的通用 runAgentLoop(messages, tools, maxSteps=8)。',
      '将每个工具的执行耗时、入参与错误写入 Trace 日志，方便排查死循环。'
    ],
    codeTitle: 'packages/agent-core/runtime.ts — 通用多工具 while 编排循环',
    code: `export async function runToolLoop(messages: any[], registry: Record<string, Function>, maxSteps = 8) {
  for (let step = 0; step < maxSteps; step++) {
    const msg = await callLLMWithTools(messages, Object.keys(registry));
    messages.push(msg);
    if (!msg.tool_calls?.length) return msg.content;

    const results = await Promise.all(msg.tool_calls.map(async (tc: any) => {
      const fn = registry[tc.function.name];
      try {
        const out = await fn(JSON.parse(tc.function.arguments));
        return { role: 'tool', tool_call_id: tc.id, content: JSON.stringify(out) };
      } catch (err: any) {
        return { role: 'tool', tool_call_id: tc.id, content: JSON.stringify({ error: err.message }) };
      }
    }));
    messages.push(...results);
  }
  throw new Error('Exceeded max agent steps');
}`,
    dod: ['单次请求能自动串行/并行组合至少 3 个工具生成预算内行程', '单个工具报错时模型能自主降级重试而不崩溃', '严格受 maxSteps 预算保护'],
    pitfalls: ['工具返回 20KB 原始 JSON 会瞬间撑爆上下文；务必在工具层做字段裁剪，只返回模型决策必需的精简摘要。']
  }
];
