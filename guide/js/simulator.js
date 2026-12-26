window.AGENT_GUIDE = window.AGENT_GUIDE || {};

window.AGENT_GUIDE.simulatorPresets = {
  weather: {
    title: 'Weather Agent（Phase 2 · Function Calling 单步工具调用）',
    steps: [
      {
        stage: '1. Perceive 感知输入',
        summary: '接收用户自然语言请求，尚未调用任何外部天气接口。',
        payload: `{ "role": "user", "content": "明天去上海出差，需要带伞和外套吗？" }`
      },
      {
        stage: '2. Context 组装上下文',
        summary: '注入 System Prompt 与可用工具列表（get_weather JSON Schema）。',
        payload: `{ "model": "llm-default", "tools": ["get_weather(city, date)"], "messages": ["system", "user"] }`
      },
      {
        stage: '3. Reason 模型推理决策',
        summary: '模型判断缺乏实时天气数据，不直接编造，而是输出结构化 tool_calls。',
        payload: `{ "finish_reason": "tool_calls", "tool_calls": [{ "id": "call_01", "name": "get_weather", "arguments": { "city": "Shanghai", "date": "tomorrow" } }] }`
      },
      {
        stage: '4. Act 执行外部函数',
        summary: '由后端 Runtime 校验参数并调用真实天气 API，返回精简 JSON。',
        payload: `{ "role": "tool", "tool_call_id": "call_01", "content": { "tempC": "11~16", "rainProb": "75%", "wind": "东北风4级" } }`
      },
      {
        stage: '5. Observe 汇总输出',
        summary: '模型观察工具返回结果，不再请求工具，流式输出穿衣与带伞建议，循环结束。',
        payload: `{ "finish_reason": "stop", "content": "明天上海 11–16°C 且降雨概率 75%，建议携带雨伞并穿防风外套。" }`
      }
    ]
  },
  rag: {
    title: 'Knowledge Agent（Phase 4 · pgvector 混合检索 + Rerank）',
    steps: [
      {
        stage: '1. Perceive 感知输入',
        summary: '员工提问公司报销制度，属于私有领域知识，模型训练权重中不存在。',
        payload: `{ "role": "user", "content": "海外出差餐饮补贴上限是多少？需要发票吗？" }`
      },
      {
        stage: '2. Context 检索与精排',
        summary: '问题经 Embedding 向量化，在 pgvector 召回 Top-20 并经 Rerank 精排取 Top-3。',
        payload: `{ "retrieved": [{ "id": "doc#42", "score": 0.91, "text": "海外出差餐饮实报实销，上限 80 USD/天，须附合规票据..." }] }`
      },
      {
        stage: '3. Reason 依据校验',
        summary: '模型核对 Top-3 片段是否足够支撑回答；若不足则按护栏明确拒答。',
        payload: `{ "grounding_check": "sufficient", "citations": ["doc#42"] }`
      },
      {
        stage: '4. Act 结构化引用组装',
        summary: '严格按 System Prompt 约束绑定原文段落编号，避免张冠李戴。',
        payload: `{ "answer_format": "markdown_with_citations", "max_tokens": 512 }`
      },
      {
        stage: '5. Observe 带引用流式输出',
        summary: '流式返回精准答复并附来源链接 [doc#42]，供用户一键核验原文。',
        payload: `{ "finish_reason": "stop", "content": "海外出差餐饮补贴上限为 80 美元/天，需提供合规票据实报实销 [来源: doc#42]。" }`
      }
    ]
  },
  coding: {
    title: 'Coding & Developer Agent（Phase 9–10 · MCP + 沙箱测试闭环）',
    steps: [
      {
        stage: '1. Perceive 感知目标',
        summary: '接收排障目标：修复结账接口折扣计算 NaN 的线上 Bug。',
        payload: `{ "role": "user", "goal": "定位并修复 checkout 折扣计算 NaN 问题，确保单测全绿" }`
      },
      {
        stage: '2. Context 加载 MCP 工具',
        summary: '通过 MCP Client 动态挂载 Filesystem / GitHub / Shell 沙箱工具并制定 3 步 Plan。',
        payload: `{ "plan": ["检索 discount 相关源码", "补充复现单测并修复", "运行 pnpm test 验证"] }`
      },
      {
        stage: '3. Reason 定位与修补',
        summary: '读取源码发现 coupon 为 undefined 时未设默认值，发起局部 edit_file Patch。',
        payload: `{ "tool_calls": [{ "name": "edit_file", "args": { "path": "src/checkout.ts", "patch": "const rate = coupon?.rate ?? 0;" } }] }`
      },
      {
        stage: '4. Act 沙箱运行测试',
        summary: '在隔离沙箱执行 pnpm test，获取真实退出码与测试输出作为 Observation。',
        payload: `{ "role": "tool", "name": "run_test", "content": { "exitCode": 0, "passed": 24, "failed": 0 } }`
      },
      {
        stage: '5. Observe 验证通过交付',
        summary: 'Observation 显示 24/24 测试通过，退出 while 循环并输出改动摘要与 Diff。',
        payload: `{ "finish_reason": "stop", "status": "verified", "changed_files": ["src/checkout.ts", "src/checkout.test.ts"] }`
      }
    ]
  }
};

window.AGENT_GUIDE.initSimulator = function initSimulator(announce) {
  const presets = window.AGENT_GUIDE.simulatorPresets;
  let currentKey = 'weather';
  let stepIndex = 0;
  let timer = null;

  const stagesEl = document.getElementById('sim-stages');
  const detailEl = document.getElementById('sim-detail');
  const prevBtn = document.getElementById('sim-prev');
  const nextBtn = document.getElementById('sim-next');
  const playBtn = document.getElementById('sim-play');
  const resetBtn = document.getElementById('sim-reset');
  const presetBtns = document.querySelectorAll('.sim-presets .chip-btn');

  function stopAutoPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    playBtn.setAttribute('aria-pressed', 'false');
    playBtn.textContent = '自动播放';
  }

  function render() {
    const preset = presets[currentKey];
    const step = preset.steps[stepIndex];
    stagesEl.innerHTML = preset.steps.map((s, idx) => {
      const cls = idx === stepIndex ? 'sim-stage is-active' : idx < stepIndex ? 'sim-stage is-done' : 'sim-stage';
      return `<li class="${cls}">${s.stage}</li>`;
    }).join('');

    detailEl.innerHTML = `
      <p style="margin:0 0 6px;"><strong>${preset.title}</strong> · 步骤 ${stepIndex + 1} / ${preset.steps.length}</p>
      <p style="margin:0 0 10px;color:var(--muted);">${step.summary}</p>
      <div class="code-block">
        <div class="code-bar"><span>当前步骤载荷（JSON Trace）</span></div>
        <pre role="region" aria-label="模拟器步骤载荷" tabindex="0"><code>${step.payload.replace(/</g, '&lt;')}</code></pre>
      </div>
    `;
    prevBtn.disabled = stepIndex === 0;
    nextBtn.disabled = stepIndex === preset.steps.length - 1;
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopAutoPlay();
      currentKey = btn.dataset.preset;
      stepIndex = 0;
      presetBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      render();
      announce(`已切换模拟场景：${presets[currentKey].title}`);
    });
  });

  prevBtn.addEventListener('click', () => {
    stopAutoPlay();
    if (stepIndex > 0) { stepIndex--; render(); }
  });
  nextBtn.addEventListener('click', () => {
    stopAutoPlay();
    if (stepIndex < presets[currentKey].steps.length - 1) { stepIndex++; render(); }
  });
  resetBtn.addEventListener('click', () => {
    stopAutoPlay();
    stepIndex = 0;
    render();
  });
  playBtn.addEventListener('click', () => {
    if (timer) { stopAutoPlay(); return; }
    if (stepIndex >= presets[currentKey].steps.length - 1) stepIndex = 0;
    render();
    playBtn.setAttribute('aria-pressed', 'true');
    playBtn.textContent = '暂停播放';
    timer = setInterval(() => {
      if (stepIndex < presets[currentKey].steps.length - 1) {
        stepIndex++;
        render();
      } else {
        stopAutoPlay();
      }
    }, 1800);
  });

  render();
};
