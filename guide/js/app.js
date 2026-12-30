(function () {
  const G = window.AGENT_GUIDE || {};
  const allPhases = [].concat(G.phasesCore || [], G.phasesMultimodal || [], G.phasesAgentic || []);
  const STORAGE_PHASES = 'agentforge-completed-phases';
  const STORAGE_ENV = 'agentforge-env-checks';

  const liveEl = document.getElementById('live-status');
  function announce(msg) {
    if (!liveEl) return;
    liveEl.textContent = '';
    setTimeout(() => { liveEl.textContent = msg; }, 20);
  }

  function esc(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function loadSet(key) {
    try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch { return new Set(); }
  }
  function saveSet(key, set) {
    try { localStorage.setItem(key, JSON.stringify(Array.from(set))); } catch {}
  }

  function codeBlockHtml(title, code, idx) {
    const id = `code-snippet-${idx}`;
    return `
      <div class="code-block">
        <div class="code-bar">
          <span>${esc(title)}</span>
          <button type="button" class="btn-secondary copy-btn" data-copy-target="${id}">复制<span class="visually-hidden"> ${esc(title)}</span></button>
        </div>
        <pre role="region" aria-label="${esc(title)}" tabindex="0"><code id="${id}">${esc(code)}</code></pre>
      </div>`;
  }

  const completedPhases = loadSet(STORAGE_PHASES);
  const completedEnv = loadSet(STORAGE_ENV);
  let codeCounter = 0;

  function renderCapabilities() {
    document.getElementById('capabilities-grid').innerHTML = (G.capabilities || []).map((c) => `
      <button type="button" class="cap-btn" data-jump-phase="${c.phase}">
        <strong>${esc(c.name)}</strong>
        <small>Phase ${c.phase} · ${esc(c.summary)}</small>
      </button>`).join('');

    document.getElementById('learning-order').innerHTML = (G.learningOrder || []).map((o) => `
      <li><strong>Step ${o.step} · ${esc(o.title)}</strong><br><span style="color:var(--muted)">${esc(o.desc)}</span></li>`).join('');
  }

  function renderSetup() {
    document.getElementById('stack-grid').innerHTML = (G.techStack || []).map((g) => `
      <article class="info-card">
        <h3 style="margin-top:0">${esc(g.group)}</h3>
        <ul style="margin:0;padding-left:18px">${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </article>`).join('');

    document.getElementById('env-checklist').innerHTML = (G.envChecklist || []).map((item) => {
      const checked = completedEnv.has(item.id) ? 'checked' : '';
      return `
        <label class="check-item" for="env-${item.id}">
          <input type="checkbox" id="env-${item.id}" data-env-id="${item.id}" ${checked}>
          <span>${esc(item.label)}</span>
        </label>`;
    }).join('');

    document.getElementById('starter-templates').innerHTML = (G.starterTemplates || [])
      .map((t) => codeBlockHtml(t.title, t.code, ++codeCounter)).join('');
  }

  function renderPhases() {
    const container = document.getElementById('phases-container');
    const sidebarList = document.getElementById('sidebar-phases');

    container.innerHTML = allPhases.map((p) => {
      const done = completedPhases.has(String(p.phase));
      const openAttr = p.phase === 0 ? 'open' : '';
      const searchText = `${p.phase} ${p.name} ${p.subtitle} ${p.desc} ${p.apis.join(' ')} ${p.resources.join(' ')}`.toLowerCase();
      return `
        <details id="phase-${p.phase}" class="phase-card ${done ? 'is-completed' : ''}" data-phase="${p.phase}" data-group="${p.group}" data-search="${esc(searchText)}" ${openAttr}>
          <summary>
            <span>Phase ${p.phase} · ${esc(p.name)}</span>
            <span style="color:var(--muted);font-weight:400">— ${esc(p.subtitle)}</span>
            <span class="badge-row" style="margin-left:auto">
              ${p.apis.map((a) => `<span class="badge">${esc(a)}</span>`).join('')}
              ${done ? '<span class="badge badge-done">已完成</span>' : ''}
            </span>
          </summary>
          <div class="phase-body">
            <div class="phase-top-bar">
              <div class="badge-row">
                <span class="badge badge-res">新增资源：${esc(p.resources.join(' / '))}</span>
                <span class="badge badge-res">${esc(p.desc)}</span>
              </div>
              <label class="check-item" for="done-phase-${p.phase}" style="padding:6px 10px">
                <input type="checkbox" id="done-phase-${p.phase}" data-phase-done="${p.phase}" ${done ? 'checked' : ''}>
                <span>标记 Phase ${p.phase} 已完成</span>
              </label>
            </div>
            <div class="callout-box">
              <strong>核心原理：</strong>${esc(p.principle)}
              <div class="flow-strip" style="margin-top:8px">
                ${p.flow.map((f, i) => `<span class="flow-node">${esc(f)}</span>${i < p.flow.length - 1 ? '<span aria-hidden="true">→</span>' : ''}`).join('')}
              </div>
            </div>
            <div>
              <strong>开发步骤（在 agentforge-lab 中增量落地）：</strong>
              <ol style="margin:6px 0 0;padding-left:20px">${p.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
            </div>
            ${codeBlockHtml(p.codeTitle, p.code, ++codeCounter)}
            <div class="phase-cols">
              <div class="callout-box">
                <strong>验收标准（DoD）</strong>
                <ul style="margin:6px 0 0;padding-left:18px">${p.dod.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
              </div>
              <div class="callout-box callout-warn">
                <strong>避坑提示（Pitfalls）</strong>
                <ul style="margin:6px 0 0;padding-left:18px">${p.pitfalls.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
              </div>
            </div>
          </div>
        </details>`;
    }).join('');

    sidebarList.innerHTML = allPhases.map((p) => `
      <li><a href="#phase-${p.phase}" data-jump-phase="${p.phase}">
        <span>P${p.phase} · ${esc(p.name)}</span>
        <span class="phase-dot ${completedPhases.has(String(p.phase)) ? 'is-done' : ''}" data-dot-phase="${p.phase}"></span>
      </a></li>`).join('');
  }

  function renderScenariosAndResources() {
    document.getElementById('scenarios-grid').innerHTML = (G.scenarios || []).map((s) => `
      <article class="info-card">
        <div class="badge-row" style="margin-bottom:8px">${s.phases.map((ph) => `<span class="badge">${esc(ph)}</span>`).join('')}</div>
        <h3 style="margin:0 0 6px">${esc(s.title)}</h3>
        <p style="margin:0 0 6px;color:var(--muted)"><strong>痛点：</strong>${esc(s.pain)}</p>
        <p style="margin:0;font-size:0.86rem"><strong>关键指标：</strong>${esc(s.kpi)}</p>
      </article>`).join('');

    const tbl = G.archTable;
    document.getElementById('arch-table').innerHTML = `
      <caption>${esc(tbl.caption)}</caption>
      <thead><tr>${tbl.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${tbl.rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;

    document.getElementById('frameworks-grid').innerHTML = (G.frameworks || []).map((f) => `
      <article class="info-card"><h3 style="margin:0 0 6px">${esc(f.name)}</h3><p style="margin:0;color:var(--muted)">${esc(f.desc)}</p></article>`).join('');

    document.getElementById('pillars-grid').innerHTML = (G.pillars || []).map((p) => `
      <article class="info-card"><h3 style="margin:0 0 6px">${esc(p.title)}</h3><p style="margin:0;color:var(--muted)">${esc(p.desc)}</p></article>`).join('');

    document.getElementById('milestones-grid').innerHTML = (G.milestones || []).map((m) => `
      <article class="info-card"><h3 style="margin:0 0 6px">${esc(m.week)}</h3><p style="margin:0;color:var(--muted)">${esc(m.detail)}</p></article>`).join('');

    document.getElementById('resources-grid').innerHTML = (G.resources || []).map((r) => `
      <article class="info-card">
        <h3 style="margin:0 0 6px"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a></h3>
        <p style="margin:0;color:var(--muted)">${esc(r.desc)}</p>
      </article>`).join('');
  }

  function renderProtocols() {
    const host = document.getElementById('protocols-sections');
    if (host && Array.isArray(G.protocols)) {
      host.innerHTML = G.protocols.map((p) => `
        <section id="${esc(p.id)}" class="section">
          <h2>${esc(p.title)}</h2>
          <p class="section-intro">${esc(p.tagline)}</p>
          <div class="badge-row" style="margin-bottom:14px">
            ${p.badges.map((b) => `<span class="badge">${esc(b)}</span>`).join('')}
          </div>
          <div class="callout-box" style="margin-bottom:14px">
            <strong>核心原理与协议定位：</strong>${esc(p.principle)}
            <div class="flow-strip" style="margin-top:8px">
              ${p.flow.map((f, i) => `<span class="flow-node">${esc(f)}</span>${i < p.flow.length - 1 ? '<span aria-hidden="true">→</span>' : ''}`).join('')}
            </div>
          </div>
          <div class="card-grid-3">
            ${p.highlights.map((h) => `<article class="info-card"><h3 style="margin:0 0 6px">${esc(h.label)}</h3><p style="margin:0;color:var(--muted)">${esc(h.text)}</p></article>`).join('')}
          </div>
          <h3>在 AgentForge Lab 中的实战落地步骤</h3>
          <ol style="margin:0 0 14px;padding-left:20px">${p.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
          ${codeBlockHtml(p.codeTitle, p.code, ++codeCounter)}
          <div class="phase-cols" style="margin-top:14px">
            <div class="callout-box">
              <strong>典型应用场景</strong>
              <ul style="margin:6px 0 0;padding-left:18px">${p.scenarios.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
            </div>
            <div class="callout-box callout-warn">
              <strong>工程避坑提示</strong>
              <ul style="margin:6px 0 0;padding-left:18px">${p.pitfalls.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
            </div>
          </div>
        </section>`).join('');
    }
    const mat = G.protocolMatrix;
    const matEl = document.getElementById('protocol-matrix-table');
    if (mat && matEl) {
      matEl.innerHTML = `
        <caption>${esc(mat.caption)}</caption>
        <thead><tr>${mat.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${mat.rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    }
  }

  function updateProgressUI() {
    const count = completedPhases.size;
    document.getElementById('progress-count').textContent = `${count} / ${allPhases.length}`;
    document.getElementById('progress-bar').value = count;
    allPhases.forEach((p) => {
      const done = completedPhases.has(String(p.phase));
      const card = document.getElementById(`phase-${p.phase}`);
      const dot = document.querySelector(`[data-dot-phase="${p.phase}"]`);
      if (card) card.classList.toggle('is-completed', done);
      if (dot) dot.classList.toggle('is-done', done);
    });
  }

  function setupThemeToggle() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const btn = document.getElementById('theme-toggle');
    const getSystem = () => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    btn.addEventListener('click', () => {
      let stored = null;
      try { stored = localStorage.getItem('color-scheme'); } catch {}
      const rendered = stored === 'light' || stored === 'dark' ? stored : getSystem();
      const target = rendered === 'dark' ? 'light' : 'dark';
      const nextMeta = target === getSystem() ? 'light dark' : target;
      meta.content = nextMeta;
      try {
        if (nextMeta === 'light dark') localStorage.removeItem('color-scheme');
        else localStorage.setItem('color-scheme', nextMeta);
      } catch {}
      announce(`主题已切换为${target === 'dark' ? '深色' : '浅色'}`);
    });
    window.addEventListener('storage', (e) => {
      if (e.key === 'color-scheme') meta.content = e.newValue ?? 'light dark';
    });
  }

  function setupInteractions() {
    let activeFilter = 'all';
    const searchInput = document.getElementById('guide-search');
    const toggleAllBtn = document.getElementById('toggle-all-phases');
    const emptyEl = document.getElementById('filter-empty');

    function syncToggleAllState() {
      const visible = Array.from(document.querySelectorAll('.phase-card:not([hidden])'));
      const allOpen = visible.length > 0 && visible.every((d) => d.open);
      toggleAllBtn.setAttribute('aria-expanded', String(allOpen));
    }

    function applyFilter() {
      const q = (searchInput.value || '').trim().toLowerCase();
      let shown = 0;
      document.querySelectorAll('.phase-card').forEach((card) => {
        const matchGroup = activeFilter === 'all' || card.dataset.group === activeFilter;
        const matchQuery = !q || card.dataset.search.includes(q);
        card.hidden = !(matchGroup && matchQuery);
        if (!card.hidden) shown++;
      });
      emptyEl.hidden = shown > 0;
      syncToggleAllState();
    }

    document.querySelectorAll('.filter-bar .chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        document.querySelectorAll('.filter-bar .chip-btn').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        applyFilter();
      });
    });

    let searchComposing = false;
    searchInput.addEventListener('compositionstart', () => { searchComposing = true; });
    searchInput.addEventListener('compositionend', () => {
      searchComposing = false;
      applyFilter();
    });
    searchInput.addEventListener('input', (e) => {
      if (e.isComposing || searchComposing) return;
      applyFilter();
    });

    toggleAllBtn.addEventListener('click', () => {
      const expand = toggleAllBtn.getAttribute('aria-expanded') !== 'true';
      document.querySelectorAll('.phase-card:not([hidden])').forEach((d) => { d.open = expand; });
      syncToggleAllState();
    });

    document.getElementById('phases-container').addEventListener('toggle', syncToggleAllState, { capture: true });

    document.addEventListener('click', async (e) => {
      const jump = e.target.closest('[data-jump-phase]');
      if (jump) {
        const target = document.getElementById(`phase-${jump.dataset.jumpPhase}`);
        if (target) {
          target.hidden = false;
          target.open = true;
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          syncToggleAllState();
        }
        return;
      }

      const copyBtn = e.target.closest('.copy-btn');
      if (copyBtn) {
        const codeEl = document.getElementById(copyBtn.dataset.copyTarget);
        if (!codeEl) return;
        const text = codeEl.textContent || '';
        let ok = false;
        try {
          await navigator.clipboard.writeText(text);
          ok = true;
        } catch {
          const ta = Object.assign(document.createElement('textarea'), { value: text });
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:0;opacity:0';
          document.body.append(ta);
          ta.select();
          try { ok = document.execCommand('copy'); } finally { ta.remove(); }
        }
        const prev = copyBtn.firstChild.textContent;
        copyBtn.firstChild.textContent = ok ? '已复制' : '复制失败';
        announce(ok ? '代码已复制到剪贴板' : '复制失败');
        setTimeout(() => { copyBtn.firstChild.textContent = prev; }, 1600);
      }
    });

    document.addEventListener('change', (e) => {
      const phaseId = e.target.dataset.phaseDone;
      if (phaseId !== undefined) {
        if (e.target.checked) completedPhases.add(phaseId);
        else completedPhases.delete(phaseId);
        saveSet(STORAGE_PHASES, completedPhases);
        updateProgressUI();
        announce(`Phase ${phaseId} 已标记为${e.target.checked ? '已完成' : '未完成'}`);
      }
      const envId = e.target.dataset.envId;
      if (envId !== undefined) {
        if (e.target.checked) completedEnv.add(envId);
        else completedEnv.delete(envId);
        saveSet(STORAGE_ENV, completedEnv);
      }
    });

    syncToggleAllState();
    if (typeof G.initSearch === 'function') G.initSearch(announce, syncToggleAllState);
  }

  renderCapabilities();
  renderSetup();
  renderPhases();
  renderScenariosAndResources();
  renderProtocols();
  updateProgressUI();
  setupThemeToggle();
  setupInteractions();
  if (typeof G.initSimulator === 'function') G.initSimulator(announce);
})();
