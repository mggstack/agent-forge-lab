window.AGENT_GUIDE = window.AGENT_GUIDE || {};

window.AGENT_GUIDE.initSearch = function initSearch(announce, onPhaseJump) {
  const G = window.AGENT_GUIDE || {};
  const input = document.getElementById('guide-search');
  const panel = document.getElementById('search-results');
  if (!input || !panel) return;

  function esc(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlight(text, q) {
    const safe = esc(text);
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(`(${escapedQ})`, 'gi'), '<mark>$1</mark>');
  }

  const allPhases = [].concat(G.phasesCore || [], G.phasesMultimodal || [], G.phasesAgentic || []);
  const index = [];

  allPhases.forEach((p) => {
    index.push({
      kind: 'Phase',
      title: `Phase ${p.phase} · ${p.name}`,
      snippet: `${p.subtitle} — ${p.apis.join(' / ')}`,
      targetId: `phase-${p.phase}`,
      phase: p.phase,
      titleKey: `phase ${p.phase} ${p.name} ${p.subtitle} ${p.apis.join(' ')}`.toLowerCase(),
      bodyKey: `${p.desc} ${p.resources.join(' ')} ${p.principle} ${p.pitfalls.join(' ')}`.toLowerCase()
    });
  });

  (G.protocols || []).forEach((p) => {
    index.push({
      kind: '协议',
      title: `${p.codeName} · ${p.title.replace(/^\d+\.\s*/, '')}`,
      snippet: p.tagline,
      targetId: p.id,
      titleKey: `${p.codeName} ${p.title} ${p.badges.join(' ')}`.toLowerCase(),
      bodyKey: `${p.tagline} ${p.principle} ${p.scenarios.join(' ')}`.toLowerCase()
    });
  });

  (G.capabilities || []).forEach((c) => {
    index.push({
      kind: 'API',
      title: `${c.name}（Phase ${c.phase}）`,
      snippet: c.summary,
      targetId: `phase-${c.phase}`,
      phase: c.phase,
      titleKey: `${c.name} phase ${c.phase}`.toLowerCase(),
      bodyKey: c.summary.toLowerCase()
    });
  });

  (G.scenarios || []).forEach((s) => {
    index.push({
      kind: '场景',
      title: s.title,
      snippet: `${s.phases.join(' + ')} · ${s.pain}`,
      targetId: 'scenarios',
      titleKey: `${s.title} ${s.phases.join(' ')}`.toLowerCase(),
      bodyKey: `${s.pain} ${s.kpi}`.toLowerCase()
    });
  });

  (G.frameworks || []).forEach((f) => {
    index.push({
      kind: '框架',
      title: f.name,
      snippet: f.desc,
      targetId: 'production',
      titleKey: f.name.toLowerCase(),
      bodyKey: f.desc.toLowerCase()
    });
  });

  (G.techStack || []).forEach((g) => {
    index.push({
      kind: '环境',
      title: g.group,
      snippet: g.items.join(' · '),
      targetId: 'setup',
      titleKey: g.group.toLowerCase(),
      bodyKey: g.items.join(' ').toLowerCase()
    });
  });

  let results = [];
  let activeIdx = -1;
  let isComposing = false;

  function closePanel() {
    panel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    activeIdx = -1;
  }

  function jumpTo(item) {
    if (!item) return;
    closePanel();
    const target = document.getElementById(item.targetId);
    if (!target) return;
    if (item.phase !== undefined) {
      target.hidden = false;
      target.open = true;
      if (typeof onPhaseJump === 'function') onPhaseJump();
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    announce(`已跳转到 ${item.title}`);
  }

  function renderResults(q) {
    if (!q) {
      closePanel();
      return;
    }
    const scored = [];
    for (const item of index) {
      const inTitle = item.titleKey.includes(q);
      const inBody = !inTitle && item.bodyKey.includes(q);
      if (!inTitle && !inBody) continue;
      scored.push({ item, score: inTitle ? 2 : 1 });
    }
    scored.sort((a, b) => b.score - a.score);
    results = scored.slice(0, 10).map((s) => s.item);
    activeIdx = results.length > 0 ? 0 : -1;

    if (results.length === 0) {
      panel.innerHTML = `<div class="search-empty">未找到与 “${esc(q)}” 匹配的内容</div>`;
    } else {
      panel.innerHTML = `
        <div class="search-summary">找到 ${scored.length} 条结果（展示前 ${results.length} 条，↑↓ 选择 / Enter 跳转）</div>
        ${results.map((item, i) => `
          <button type="button" id="search-opt-${i}" role="option" aria-selected="${i === 0}" class="search-result-item ${i === 0 ? 'is-active' : ''}" data-search-idx="${i}">
            <span class="search-result-head">
              <span class="badge">${esc(item.kind)}</span>
              <strong>${highlight(item.title, q)}</strong>
            </span>
            <span class="search-result-snippet">${highlight(item.snippet, q)}</span>
          </button>`).join('')}
      `;
    }
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (activeIdx >= 0) input.setAttribute('aria-activedescendant', `search-opt-${activeIdx}`);
    announce(`搜索找到 ${scored.length} 条结果`);
  }

  function updateActive(nextIdx) {
    if (results.length === 0) return;
    activeIdx = (nextIdx + results.length) % results.length;
    panel.querySelectorAll('.search-result-item').forEach((el, idx) => {
      const active = idx === activeIdx;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', String(active));
      if (active) el.scrollIntoView({ block: 'nearest' });
    });
    input.setAttribute('aria-activedescendant', `search-opt-${activeIdx}`);
  }

  input.addEventListener('compositionstart', () => {
    isComposing = true;
  });
  input.addEventListener('compositionend', () => {
    isComposing = false;
    renderResults((input.value || '').trim().toLowerCase());
  });
  input.addEventListener('input', (e) => {
    if (e.isComposing || isComposing) return;
    renderResults((input.value || '').trim().toLowerCase());
  });
  input.addEventListener('focus', () => {
    if (isComposing) return;
    const q = (input.value || '').trim().toLowerCase();
    if (q) renderResults(q);
  });
  input.addEventListener('keydown', (e) => {
    if (e.isComposing || isComposing || e.keyCode === 229) return;
    if (panel.hidden && e.key !== 'Enter') return;
    if (e.key === 'ArrowDown') { e.preventDefault(); updateActive(activeIdx + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); updateActive(activeIdx - 1); }
    else if (e.key === 'Enter' && results.length > 0) { e.preventDefault(); jumpTo(results[Math.max(0, activeIdx)]); }
    else if (e.key === 'Escape') { closePanel(); }
  });

  panel.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-search-idx]');
    if (!btn) return;
    jumpTo(results[Number(btn.dataset.searchIdx)]);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-search')) closePanel();
  });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;
    if ((e.key === '/' && !isTyping) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      input.focus();
      input.select();
    }
  });
};
