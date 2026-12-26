window.AGENT_GUIDE = window.AGENT_GUIDE || {};
window.AGENT_GUIDE.phasesMultimodal = [
  {
    phase: 4,
    group: 'multimodal',
    name: 'Knowledge Agent',
    subtitle: '基于 pgvector 的企业知识库 RAG 问答',
    desc: '基于文档构建知识库问答，掌握 RAG。',
    apis: ['Embedding', 'Rerank'],
    resources: ['PostgreSQL', 'pgvector', 'Embedding'],
    principle: 'RAG（检索增强生成）分离线索引与在线检索两条链路：离线将文档切片（Chunking）→ Embedding 向量化存入 PostgreSQL pgvector；在线把问题向量化做 HNSW 相似度召回 + 关键词混合检索，再经 Rerank 精排 Top-K 片段注入 Prompt 并强制附带引用来源。',
    flow: ['文档切片 + 元数据', 'Embedding 入库 pgvector', 'Query 向量 + 关键词混合召回', 'Rerank 精排 Top-5', '带 Citation 约束生成回答'],
    steps: [
      '在 PostgreSQL 启用 CREATE EXTENSION vector; 并用 Drizzle 建立 doc_chunks 表与 HNSW 索引。',
      '编写递归字符切分器（chunkSize 500–800 字，overlap 80 字，保留标题层级元数据）。',
      '实现 search_knowledge 工具：余弦相似度召回 Top-20 → Rerank 取 Top-5 → 强制输出 [来源#id]。'
    ],
    codeTitle: 'packages/agent-core/rag-store.ts — pgvector 相似度检索 SQL',
    code: `export async function searchChunks(db: any, queryVec: number[], topK = 5) {
  const vecLiteral = \`[\${queryVec.join(',')}]\`;
  const { rows } = await db.query(
    \`SELECT id, doc_title, content, 1 - (embedding <=> $1::vector) AS score
     FROM doc_chunks
     ORDER BY embedding <=> $1::vector
     LIMIT $2\`,
    [vecLiteral, topK]
  );
  return rows;
}`,
    dod: ['知识库内有答案时准确率高且附带原文段落引用', '知识库外的问题明确拒答“未找到相关依据”而非编造', '混合检索+Rerank 对专有名词召回明显优于纯向量'],
    pitfalls: ['切片破坏表格/代码块上下文是 RAG 幻觉第一元凶；入库与查询必须使用完全相同的 Embedding 模型与维度。']
  },
  {
    phase: 5,
    group: 'multimodal',
    name: 'Vision Agent',
    subtitle: '图像理解与多模态视觉结构化分析',
    desc: '理解图片内容并完成视觉分析，掌握 Vision。',
    apis: ['Vision', 'JSON Output'],
    resources: ['Vision API'],
    principle: '多模态模型将图像编码为视觉 tokens 与文本统一进入注意力机制。工程上常把 Vision API 与 Phase 1 的 JSON Schema 组合，把截图、票据、UI 稿或质检照片直接解析为可自动化流转的结构化判定结果。',
    flow: ['图片上传/Base64', '压缩分辨率与格式校验', '构造多模态 content[] 消息', 'Vision 模型推理 + Schema 输出', '业务归档/告警'],
    steps: [
      '封装图片预处理：限制长边 ≤ 1536px、限制体积，输出标准 data URL 或签名对象存储 URL。',
      '在 messages.content 数组组合 { type: "text" } 与 { type: "image_url" }。',
      '结合 Zod Schema 输出发票字段/UI 缺陷列表（含坐标区域与严重级别）。'
    ],
    codeTitle: 'agents/phase-05-vision/inspect.ts — 多模态消息载荷示例',
    code: `export function buildVisionMessage(prompt: string, base64Png: string) {
  return [{
    role: 'user',
    content: [
      { type: 'text', text: prompt },
      { type: 'image_url', image_url: { url: \`data:image/png;base64,\${base64Png}\`, detail: 'high' } }
    ]
  }];
}`,
    dod: ['能准确识别截图报错、票据关键金额或 UI 排版异常', '输出严格符合预设 JSON Schema', '支持多图对比分析'],
    pitfalls: ['直接传 4K 原图会暴增 Vision token 成本与请求延迟；生产环境务必先缩放压缩并合理区分 low/high detail。']
  },
  {
    phase: 6,
    group: 'multimodal',
    name: 'Image Agent',
    subtitle: '文生图提示词改写与资产生产闭环',
    desc: '根据文本生成图片，掌握 Image Generation。',
    apis: ['Image Gen', 'Vision'],
    resources: ['Image Generation API'],
    principle: '优质文生图 Agent 通常是“两段式协同”：先用文本 LLM 把用户的简短需求扩写为包含构图、光影、风格、负面约束的专业英文 Prompt，再调用 Image Generation API 生成图片并落盘到本地/S3，进阶可接 Phase 5 Vision 做自动质检重试。',
    flow: ['简短中文需求', 'LLM 提示词扩写优化', '调用 Image Generation API', '保存 Local / S3 存储', '可选 Vision 质检迭代'],
    steps: [
      '实现 Prompt Enhancer：将业务诉求改写为结构化画质/构图 Prompt 并记录版本。',
      '对接图像生成接口，抽象 StorageAdapter（开发写 local ./uploads，生产切 S3/R2）。',
      '返回可访问 URL 与生成元数据（seed、prompt、尺寸），支持二次局部修改。'
    ],
    codeTitle: 'agents/phase-06-image/generate.ts — 提示词扩写 + 图像生成落盘',
    code: `export async function generateAsset(brief: string) {
  const refinedPrompt = await expandVisualPrompt(brief);
  const res = await fetch(\`\${process.env.LLM_BASE_URL}/images/generations\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: \`Bearer \${process.env.LLM_API_KEY}\` },
    body: JSON.stringify({ model: 'gpt-image-1', prompt: refinedPrompt, size: '1024x1024' })
  });
  const { data } = await res.json();
  return saveImageToStorage(data[0].b64_json, refinedPrompt);
}`,
    dod: ['输入一句话需求能稳定产出风格一致的海报/插图', '图片文件与 Prompt 元数据持久化关联', '支持安全内容审核与失败重试'],
    pitfalls: ['Image API 返回的临时 URL 通常 1 小时过期，绝不能直接存库给前端长期引用，必须转存到自己的 Local/S3 存储。']
  },
  {
    phase: 7,
    group: 'multimodal',
    name: 'Meeting Agent',
    subtitle: '会议录音转写、纪要抽取与语音播报',
    desc: '转录会议、总结内容并生成语音，掌握 Audio API。',
    apis: ['Audio(STT/TTS)', 'JSON Output'],
    resources: ['Speech API'],
    principle: '串联完整语音处理管线：长录音切片 → STT（Speech-to-Text）带时间戳转写 → LLM 抽取结构化会议纪要（决策、待办 Owner、截止时间）→ TTS（Text-to-Speech）合成 60 秒精简语音简报，适合异步队列执行。',
    flow: ['上传会议音频', 'STT 语音转文字', 'LLM 抽取纪要与 Action Items', 'TTS 生成语音播报 MP3', '归档全文与任务卡片'],
    steps: [
      '使用 FormData 调用 /audio/transcriptions 获取带分段时间戳的逐字稿。',
      '复用 Phase 1 的 Structured Output 提取 summary、decisions[]、actionItems[]。',
      '调用 /audio/speech 将 200 字高管摘要转为音频流并保存到文件存储。'
    ],
    codeTitle: 'agents/phase-07-meeting/pipeline.ts — STT → 纪要 → TTS 管线',
    code: `export async function processMeetingAudio(audioBlob: Blob) {
  const form = new FormData();
  form.append('file', audioBlob, 'meeting.mp3');
  form.append('model', 'whisper-1');
  const stt = await fetch(\`\${process.env.LLM_BASE_URL}/audio/transcriptions\`, {
    method: 'POST',
    headers: { Authorization: \`Bearer \${process.env.LLM_API_KEY}\` },
    body: form
  }).then(r => r.json());
  const minutes = await summarizeMeetingStructured(stt.text);
  const voiceBrief = await synthesizeSpeech(minutes.executiveSummary);
  return { transcript: stt.text, minutes, voiceBrief };
}`,
    dod: ['支持 10 分钟以上会议音频分段转写不超时', '准确抽出负责人与待办事项 JSON', '输出可播放的中文语音简报'],
    pitfalls: ['音频接口通常有单文件 25MB 限制，超过需先用 ffmpeg 按静音段切片并合并时间戳。']
  },
  {
    phase: 8,
    group: 'multimodal',
    name: 'Document Agent',
    subtitle: '多格式长文档阅读、分析与引用问答',
    desc: '阅读、分析和问答各类文档，掌握 File API。',
    apis: ['File API', 'Embedding'],
    resources: ['File API'],
    principle: '理解 File API 生命周期（上传 → 状态轮询 → 关联推理 → 清理过期文件），并掌握工程路由决策：单份 50 页内高密研报/合同优先走长上下文 File API 保持全局连贯，跨数百份文档集合则路由到 Phase 4 的 RAG 知识库。',
    flow: ['上传 PDF/DOCX/CSV', 'File API 托管与解析', '路由：长上下文直读 vs RAG', '跨页对比与条款抽取', '返回页码引用并清理文件'],
    steps: [
      '封装 File API 上传、查询状态与删除接口，数据库记录 file_id 与业务文档映射。',
      '实现智能路由：按页数/文件数动态决定直传 File API 或切入 pgvector 检索。',
      '在输出中强制标注页码/章节引用，支持合同风险点审阅与财报指标对比。'
    ],
    codeTitle: 'agents/phase-08-document/files.ts — File API 上传与生命周期封装',
    code: `export async function uploadDocument(fileBuffer: Buffer, filename: string) {
  const form = new FormData();
  form.append('purpose', 'user_data');
  form.append('file', new Blob([fileBuffer]), filename);
  const res = await fetch(\`\${process.env.LLM_BASE_URL}/files\`, {
    method: 'POST',
    headers: { Authorization: \`Bearer \${process.env.LLM_API_KEY}\` },
    body: form
  });
  return res.json(); // { id: 'file-...', status: 'processed' }
}`,
    dod: ['支持 PDF/Markdown/CSV 上传与精准页码问答', '能对比两份合同条款差异并输出结构化风险表', '实现过期文件自动清理避免存储泄漏'],
    pitfalls: ['扫描版 PDF 没有可选文字层时，纯文本解析会得到空串；必须自动检测并降级到 Phase 5 Vision OCR 管线。']
  }
];
