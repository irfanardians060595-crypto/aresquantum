(() => {
  'use strict';
  const cfg = window.ARES_CONFIG;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const number = value => Number.isFinite(Number(value)) ? new Intl.NumberFormat('en-US').format(Number(value)) : '—';
  const state = {
    api: 'pending', rpc: 'pending', apiBase: cfg.entangleApiBase, rpcUrl: cfg.elysiumRpc,
    lastBlock: null, lastBlockDetail: null, blockHistory: [], latency: null, githubTokenHint: false, source: 'checking',
    repoRows: [], orgRows: [], devRows: [], paperRows: [], paperSource: 'offline', dataSource: 'offline', quantumCanvasFrames: [], selectedDiscipline: 'algorithms'
  };

  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 3400);
  }

  function setSourceStatus(status, message) {
    state.api = status;
    const el = $('#source-status');
    if (!el) return;
    el.innerHTML = `<span class="status-dot ${status}"></span><span>${escapeHtml(message)}</span>`;
    el.setAttribute('title', 'Click to configure live data sources');
  }

  function setChainStatus(status, message) {
    state.rpc = status;
    const badge = $('#chain-badge');
    const pageBadge = $('#chain-badge-page');
    [badge, pageBadge].filter(Boolean).forEach(el => {
      el.classList.toggle('online', status === 'online');
      el.classList.toggle('offline', status === 'offline');
      const label = status === 'online' ? 'ELYSIUM LIVE' : status === 'offline' ? 'RPC OFFLINE' : 'VERIFYING RPC';
      el.innerHTML = `<i></i> ${label}`;
    });
    const dot = $('#side-chain-dot');
    if (dot) dot.style.background = status === 'online' ? '#76e7ba' : status === 'offline' ? '#ff788f' : '#e3ba63';
    const side = $('#side-chain-status');
    if (side) side.textContent = status === 'online' ? 'Elysium verified' : status === 'offline' ? 'RPC not responding' : 'Checking Elysium';
    const introDot = $('#intro-network-dot');
    if (introDot) introDot.className = `intro-network-dot ${status}`;
    const introLabel = $('#intro-network-label');
    if (introLabel) introLabel.textContent = status === 'online' ? 'ELYSIUM LIVE' : status === 'offline' ? 'ELYSIUM OFFLINE' : 'VERIFYING ELYSIUM';
    const rpcStatus = $('#rpc-status');
    if (rpcStatus) rpcStatus.textContent = status === 'online' ? 'Connected · chain 99901' : status === 'offline' ? 'Unavailable' : 'Checking…';
    const metric = $('#metric-chain-state');
    if (metric) metric.textContent = status === 'online' ? 'Mainnet verified' : status === 'offline' ? 'Provider unreachable' : 'Checking network';
    const foot = $('#chain-foot');
    if (foot) foot.textContent = status === 'online' ? message : status === 'offline' ? message : 'Read-only mainnet check · no wallet required';
  }

  async function fetchJson(url, options = {}, timeoutMs = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...options, signal: controller.signal,
        headers: { Accept: 'application/json', ...(options.headers || {}) }
      });
      const text = await response.text();
      let parsed;
      try { parsed = text ? JSON.parse(text) : {}; } catch { parsed = { message: text.slice(0, 250) }; }
      if (!response.ok) throw new Error(parsed?.detail || parsed?.message || parsed?.error || `HTTP ${response.status}`);
      if (parsed?.error) throw new Error(parsed.error.message || parsed.error);
      return parsed;
    } finally { clearTimeout(timer); }
  }

  function unwrap(obj) {
    let value = obj;
    for (let i = 0; i < 4; i++) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) break;
      const next = value.data ?? value.result ?? value.payload;
      if (next === undefined || next === value) break;
      value = next;
    }
    return value;
  }

  function firstNumber(objects, paths) {
    for (const obj of objects.filter(Boolean)) {
      for (const path of paths) {
        const value = path.split('.').reduce((acc, part) => acc?.[part], obj);
        if (value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value))) return Number(value);
      }
    }
    return null;
  }

  function findArray(obj, keys = []) {
    if (!obj || typeof obj !== 'object') return [];
    if (Array.isArray(obj)) return obj;
    for (const key of keys) {
      const value = key.split('.').reduce((acc, part) => acc?.[part], obj);
      if (Array.isArray(value)) return value;
      if (Array.isArray(value?.items)) return value.items;
      if (Array.isArray(value?.results)) return value.results;
    }
    for (const key of ['items', 'results', 'repositories', 'organizations', 'users', 'contributors', 'data', 'result']) {
      if (Array.isArray(obj[key])) return obj[key];
    }
    return [];
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function repoDetails(repo) {
    const full = repo.full_name || repo.fullName || repo.name || repo.repository || 'Quantum repository';
    const [owner, name] = String(full).includes('/') ? String(full).split('/') : [repo.owner?.login || repo.owner || 'GitHub', full];
    return {
      full: `${owner}/${name}`, owner, name,
      description: repo.description || 'Open-source project contributing to quantum computing research and tooling.',
      language: repo.language || repo.primary_language || repo.main_language || '—',
      stars: repo.stargazers_count ?? repo.stars ?? repo.star_count,
      updated: repo.updated_at || repo.updatedAt || repo.pushed_at || repo.last_updated,
      url: repo.html_url || repo.url || `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 3) : []
    };
  }

  const disciplineCatalog = {
    algorithms: { title: 'Quantum algorithms', icon: '⌘', description: 'Algorithms translate a problem into quantum circuits, measurements, and classical optimization steps. This field includes search, simulation, optimization, and chemistry algorithms.', methods: ['QAOA', 'VQE', 'Grover', 'Shor'], pattern: /qaoa|\bvqe\b|grover|shor|algorithm|openfermion|pyquil|qiskit/i },
    qml: { title: 'Quantum machine learning', icon: '◈', description: 'Quantum machine learning explores how quantum circuits can represent, transform, or learn from data — often in hybrid workflows that combine quantum circuits with classical optimizers.', methods: ['Variational circuits', 'Quantum kernels', 'Hybrid ML', 'PennyLane'], pattern: /quantum.?machine.?learning|\bqml\b|pennylane|tensorflow.?quantum|quantum.?kernel|hybrid/i },
    hardware: { title: 'Hardware & qubits', icon: '⬡', description: 'Quantum hardware builds and controls physical qubits. Research spans superconducting circuits, trapped ions, neutral atoms, photonics, calibration, noise, and error correction.', methods: ['Superconducting', 'Trapped ions', 'Neutral atoms', 'NISQ'], pattern: /qubit|hardware|superconduct|trapped.?ion|neutral.?atom|quantum.?chip|qiskit.?runtime|cuda.?q/i },
    simulation: { title: 'Quantum simulation', icon: '◉', description: 'Classical simulators and tensor-network methods model quantum states and circuits. They help researchers test algorithms and understand where classical simulation becomes difficult.', methods: ['State vector', 'Density matrix', 'Tensor networks', 'QuTiP'], pattern: /simulat|state.?vector|tensor.?network|qutip|qulacs|qibo|cirq|quimb/i },
    chemistry: { title: 'Quantum chemistry & materials', icon: '✧', description: 'Quantum chemistry applies quantum algorithms to molecular energies, chemical reactions, materials, and many-body systems — often through hybrid variational methods.', methods: ['Molecular energy', 'VQE', 'Hamiltonians', 'Materials'], pattern: /quantum.?chem|molecular|chemistry|materials|hamiltonian|fermion|openfermion|vqe/i },
    security: { title: 'Quantum security', icon: '⬢', description: 'Quantum security spans post-quantum cryptography designed to resist quantum attacks and quantum information protocols such as quantum key distribution. These are related but distinct topics.', methods: ['Post-quantum crypto', 'QKD', 'Lattice schemes', 'Cryptanalysis'], pattern: /post.?quantum|crypt|qkd|pqc|liboqs|quantum.?safe|lattice/i }
  };

  function repoSearchText(repo) {
    const r = repoDetails(repo);
    return `${r.full} ${r.description} ${(r.topics || []).join(' ')} ${repo.language || ''}`;
  }

  function classifyRepositories(rows) {
    const counts = Object.fromEntries(Object.keys(disciplineCatalog).map(key => [key, 0]));
    (rows || []).forEach(repo => {
      const text = repoSearchText(repo);
      Object.entries(disciplineCatalog).forEach(([key, item]) => { if (item.pattern.test(text)) counts[key] += 1; });
    });
    return counts;
  }

  function renderDisciplineCounts(rows) {
    const counts = classifyRepositories(rows);
    const hasSource = state.dataSource !== 'offline' && Array.isArray(rows);
    const scopeCount = rows?.length || 0;
    const countEl = $('#discipline-index-count');
    if (countEl) countEl.textContent = hasSource ? `LIVE INDEX · ${number(scopeCount)} PROJECTS` : 'LIVE INDEX · SOURCE OFFLINE';
    Object.keys(counts).forEach(key => {
      const el = $(`#discipline-count-${key}`);
      if (el) el.textContent = hasSource ? `${counts[key]} indexed` : '— indexed';
    });
    const totals = [
      ['universe-project-count', hasSource ? rows?.length : null], ['universe-org-count', hasSource ? state.orgRows.length : null], ['universe-dev-count', hasSource ? state.devRows.length : null]
    ];
    totals.forEach(([id, value]) => { const el = $(`#${id}`); if (el) el.textContent = value == null ? '—' : number(value); });
    return counts;
  }

  function selectDiscipline(key) {
    const item = disciplineCatalog[key];
    if (!item) return;
    state.selectedDiscipline = key;
    $$('.universe-node, .discipline-node').forEach(node => node.classList.toggle('selected', node.dataset.discipline === key));
    const set = (id, value) => { const el = $(`#${id}`); if (el) el.textContent = value; };
    set('universe-inspector-index', `${String(Object.keys(disciplineCatalog).indexOf(key) + 1).padStart(2, '0')} / 06`);
    set('universe-inspector-icon', item.icon);
    set('universe-inspector-title', item.title);
    set('universe-inspector-description', item.description);
    const methods = $('#universe-inspector-methods');
    if (methods) methods.innerHTML = item.methods.map(method => `<span>${escapeHtml(method)}</span>`).join('');
    const matching = (state.repoRows || []).filter(repo => item.pattern.test(repoSearchText(repo))).slice(0, 4);
    const related = $('#universe-related-projects');
    if (related) {
      related.innerHTML = matching.length ? matching.map(repo => {
        const r = repoDetails(repo);
        return `<a class="related-project" href="${escapeHtml(r.url)}" target="_blank" rel="noopener"><span><b>${escapeHtml(r.name)}</b><small>${escapeHtml(r.owner)} · ${escapeHtml(r.language)}</small></span><i>↗</i></a>`;
      }).join('') : '<div class="related-empty">No indexed repository currently matches this field. Try refreshing the research sources or browse all projects.</div>';
    }
    set('universe-related-count', matching.length ? `${matching.length} MATCHED` : 'NO MATCHES');
    const signal = $('#universe-inspector');
    if (signal) signal.classList.remove('inspector-pulse');
    requestAnimationFrame(() => signal?.classList.add('inspector-pulse'));
  }

  function updateMetric(id, value, stateText) {
    const el = $(`#${id}`);
    if (el && value !== null && value !== undefined) {
      el.textContent = number(value);
      el.classList.add('loaded', 'metric-pop');
      setTimeout(() => el.classList.remove('metric-pop'), 700);
    }
    const statusId = `${id}-state`;
    if (stateText && $(`#${statusId}`)) $(`#${statusId}`).textContent = stateText;
  }

  function displayRepositories(rows, source = 'LIVE DATA') {
    const table = $('#repo-table');
    if (!table) return false;
    const heading = '<div class="repo-row repo-head"><span>PROJECT</span><span>LANGUAGE</span><span>STARS</span><span>UPDATED</span></div>';
    if (!Array.isArray(rows) || !rows.length) {
      table.innerHTML = heading + '<div class="repo-empty">No live repository records were returned by the connected sources.</div>';
      if ($('#repo-source')) $('#repo-source').textContent = source;
      return false;
    }
    const content = rows.slice(0, 8).map(repo => {
      const r = repoDetails(repo);
      return `<div class="repo-row"><span class="repo-name"><b><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener">${escapeHtml(r.name)}</a></b><small>${escapeHtml(r.full)}</small></span><span>${escapeHtml(r.language)}</span><span>${r.stars == null ? '—' : number(r.stars)}</span><span>${escapeHtml(formatDate(r.updated))}</span></div>`;
    }).join('');
    table.innerHTML = heading + content;
    if ($('#repo-source')) $('#repo-source').textContent = source;
    return true;
  }

  function displayResearchCards(rows) {
    const grid = $('#research-grid');
    if (!grid) return false;
    if (!Array.isArray(rows) || !rows.length) {
      grid.innerHTML = '<div class="data-empty">No live repository matches are available from the current sources.</div>';
      return false;
    }
    const colors = ['purple', 'mint', 'blue', 'pink', 'amber'];
    grid.innerHTML = rows.slice(0, 18).map((repo, index) => {
      const r = repoDetails(repo);
      const topics = r.topics.length ? r.topics : [r.language, 'Quantum research'].filter(Boolean);
      const initial = (r.name || 'Q').slice(0, 1).toUpperCase();
      return `<article class="research-card g2 reveal-card"><div class="repo-card-top"><span class="watch-icon ${colors[index % colors.length]}">${escapeHtml(initial)}</span><span class="watch-tag">GITHUB LIVE</span></div><h3>${escapeHtml(r.name)}</h3><p>${escapeHtml(r.description)}</p><div class="topic-list">${topics.slice(0, 3).map(topic => `<span>${escapeHtml(topic)}</span>`).join('')}</div><div class="research-card-foot"><span>★ ${r.stars == null ? '—' : number(r.stars)} · ${escapeHtml(r.language)}</span><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener">GitHub ↗</a></div></article>`;
    }).join('');
    observeReveal();
    return true;
  }

  function displayOrganizations(rows) {
    const wrap = $('#organization-grid');
    if (!wrap) return false;
    if (!Array.isArray(rows) || !rows.length) {
      wrap.innerHTML = '<div class="data-empty">No live organization matches are available from the current sources.</div>';
      return false;
    }
    wrap.innerHTML = rows.slice(0, 8).map((org, index) => {
      const name = org.login || org.name || org.full_name || 'Quantum organization';
      const description = org.description || org.bio || org.summary || `GitHub organization · ${number(org.followers ?? org.followers_count ?? 0)} followers`;
      const url = org.html_url || org.url || `https://github.com/${encodeURIComponent(name)}`;
      const initials = String(name).split(/[-_\s]/).filter(Boolean).slice(0, 2).map(v => v[0]).join('').toUpperCase();
      return `<article class="org-card g2 reveal-card"><div class="org-avatar">${escapeHtml(initials || 'Q')}</div><div><h3>${escapeHtml(name)}</h3><p>${escapeHtml(description)}</p><span class="topic-list"><i>GitHub live</i><i>Organization</i></span></div><a href="${escapeHtml(url)}" target="_blank" rel="noopener">Explore ↗</a></article>`;
    }).join('');
    observeReveal();
    return true;
  }

  function renderEntangleGraph(graph) {
    const svg = $('.network-svg');
    const badge = $('#network-source');
    const note = $('#network-disclaimer');
    if (!svg || !graph) return false;
    const payload = unwrap(graph) || {};
    const nodes = findArray(payload, ['nodes', 'graph.nodes', 'network.nodes', 'vertices', 'data.nodes', 'items']);
    const edges = findArray(payload, ['edges', 'graph.edges', 'network.edges', 'links', 'relationships', 'data.edges']);
    if (!nodes.length || !edges.length) return false;

    const getId = value => {
      if (value && typeof value === 'object') return value.id ?? value._id ?? value.node_id ?? value.login ?? value.name ?? '';
      return value ?? '';
    };
    const prepared = nodes.slice(0, 34).map((node, index, all) => {
      const angle = (Math.PI * 2 * index / all.length) - Math.PI / 2;
      const id = getId(node);
      return {
        id: String(id),
        label: String(node.label ?? node.name ?? node.login ?? node.username ?? node.full_name ?? id ?? `Node ${index + 1}`),
        kind: String(node.type ?? node.kind ?? node.entity_type ?? 'node').toLowerCase(),
        x: 450 + Math.cos(angle) * 320,
        y: 215 + Math.sin(angle) * 158
      };
    });
    const byId = new Map(prepared.map(node => [node.id, node]));
    const edgeMarkup = edges.slice(0, 90).map(edge => {
      const from = getId(edge.source ?? edge.from ?? edge.source_id ?? edge.org_id);
      const to = getId(edge.target ?? edge.to ?? edge.target_id ?? edge.repo_id);
      const a = byId.get(String(from));
      const b = byId.get(String(to));
      return a && b ? `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" />` : '';
    }).join('');
    if (!edgeMarkup) return false;
    const palette = ['#dba180', '#9c91d9', '#7ecab9', '#e58c91'];
    const nodeMarkup = prepared.map((node, index) => {
      const color = palette[index % palette.length];
      const label = escapeHtml(node.label.length > 21 ? `${node.label.slice(0, 19)}…` : node.label);
      const radius = index === 0 ? 18 : 9 + (index % 4) * 1.7;
      return `<g class="live-graph-node"><circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${radius}" fill="${color}"/><text x="${node.x.toFixed(1)}" y="${(node.y + radius + 14).toFixed(1)}" text-anchor="middle">${label}</text></g>`;
    }).join('');
    svg.innerHTML = `<g class="network-edges live-edges">${edgeMarkup}</g><g class="network-nodes live-nodes">${nodeMarkup}</g>`;
    if (badge) badge.textContent = `ENTANGLE LIVE GRAPH · ${prepared.length} NODES`;
    if (note) note.textContent = 'Live collaboration graph from Entangle Core. Nodes and edges are drawn from the API response; the displayed subset is capped for browser performance.';
    return true;
  }

  function displayTechnologySignals(rows) {
    const wrap = $('#technology-signals');
    if (!wrap) return;
    const catalog = [
      ['Qiskit', /qiskit/i, 'Quantum software framework'],
      ['Cirq', /\bcirq\b/i, 'Quantum circuit framework'],
      ['PennyLane', /pennylane/i, 'Quantum machine learning'],
      ['CUDA-Q', /cuda.?q/i, 'Hybrid quantum-classical programming'],
      ['QuTiP', /qutip/i, 'Quantum dynamics simulation'],
      ['QAOA / VQE', /qaoa|\bvqe\b/i, 'Variational quantum algorithms'],
      ['Quantum ML', /quantum.?machine.?learning|\bqml\b/i, 'Quantum machine learning research'],
      ['OpenQASM', /openqasm/i, 'Quantum instruction language']
    ];
    const matches = new Map();
    (Array.isArray(rows) ? rows : []).forEach(repo => {
      const topicText = Array.isArray(repo.topics) ? repo.topics.join(' ') : String(repo.topics || '');
      const text = `${repo.name || ''} ${repo.full_name || ''} ${repo.description || ''} ${topicText}`;
      catalog.forEach(([name, pattern, description]) => {
        if (pattern.test(text)) {
          const current = matches.get(name) || { name, description, count: 0 };
          current.count += 1;
          matches.set(name, current);
        }
      });
    });
    const colors = ['purple', 'blue', 'mint', 'pink', 'amber'];
    const signals = [...matches.values()].sort((a, b) => b.count - a.count).slice(0, 5);
    if (!signals.length) {
      wrap.innerHTML = '<div class="data-empty">Live quantum repositories loaded, but no matching technology labels were returned in their metadata.</div>';
      return;
    }
    wrap.innerHTML = signals.map((item, index) => `<div class="watch-row"><span class="watch-icon ${colors[index % colors.length]}">${escapeHtml(item.name.slice(0, 1))}</span><div><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.description)}</small></div><span class="watch-tag">${number(item.count)} REPOS</span></div>`).join('');
  }

  function displayDevelopers(rows) {
    const list = $('#developer-live-list');
    if (!list) return false;
    if (!Array.isArray(rows) || !rows.length) {
      list.innerHTML = '<div class="developer-empty">No live developer profiles returned by the current sources.</div>';
      return false;
    }
    list.innerHTML = rows.slice(0, 8).map(user => {
      const login = user.login || user.name || 'Contributor';
      const url = user.html_url || `https://github.com/${encodeURIComponent(login)}`;
      const avatar = user.avatar_url ? `<img src="${escapeHtml(user.avatar_url)}" alt="" loading="lazy">` : `<span>${escapeHtml(login.slice(0, 1).toUpperCase())}</span>`;
      return `<a class="developer-chip" href="${escapeHtml(url)}" target="_blank" rel="noopener">${avatar}<b>${escapeHtml(login)}</b><small>GitHub</small></a>`;
    }).join('');
    return true;
  }

  function formatFullDate(value) {
    if (!value) return 'Date unavailable';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function renderEdaDashboard(rows) {
    const repos = Array.isArray(rows) ? rows : [];
    const valid = repos.filter(repo => repo && (repo.full_name || repo.name));
    const totalStars = valid.reduce((sum, repo) => sum + Number(repo.stargazers_count ?? repo.stars ?? 0), 0);
    const totalForks = valid.reduce((sum, repo) => sum + Number(repo.forks_count ?? repo.forks ?? 0), 0);
    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = valid.filter(repo => repo.pushed_at && new Date(repo.pushed_at).getTime() >= since).length;
    const languages = new Map();
    const licenses = new Map();
    valid.forEach(repo => {
      const language = repo.language || 'Not specified';
      languages.set(language, (languages.get(language) || 0) + 1);
      const license = repo.license?.spdx_id || repo.license?.name || 'Not specified';
      licenses.set(license, (licenses.get(license) || 0) + 1);
    });
    setText('eda-repo-count', number(valid.length));
    setText('eda-star-total', number(totalStars));
    setText('eda-fork-total', number(totalForks));
    setText('eda-active-30d', number(recent));
    setText('eda-scope-note', `${valid.length} tracked public repositories · GitHub REST metadata · updated ${new Date().toLocaleTimeString()}`);

    const langWrap = $('#eda-language-chart');
    if (langWrap) {
      const entries = [...languages.entries()].sort((a,b) => b[1]-a[1]).slice(0,6);
      const max = Math.max(1, ...entries.map(item => item[1]));
      langWrap.innerHTML = entries.length ? entries.map(([name,count],i) => `<div class="eda-bar-row"><div class="eda-bar-label"><span>${escapeHtml(name)}</span><b>${count}</b></div><div class="eda-bar-track"><i class="eda-bar-fill tone-${i%5}" style="--bar:${(count/max*100).toFixed(1)}%"></i></div></div>`).join('') : '<div class="data-empty">Language statistics will appear when GitHub responds.</div>';
    }

    const domainWrap = $('#eda-domain-chart');
    if (domainWrap) {
      const counts = classifyRepositories(valid);
      const entries = Object.entries(counts).map(([key,count]) => ({ key, count, label: disciplineCatalog[key]?.title || key })).sort((a,b) => b.count-a.count);
      const max = Math.max(1, ...entries.map(item => item.count));
      domainWrap.innerHTML = entries.map((item,i) => `<div class="eda-bar-row"><div class="eda-bar-label"><span>${escapeHtml(item.label)}</span><b>${item.count}</b></div><div class="eda-bar-track"><i class="eda-bar-fill tone-${(i+1)%5}" style="--bar:${(item.count/max*100).toFixed(1)}%"></i></div></div>`).join('');
    }

    const activityWrap = $('#eda-activity-chart');
    if (activityWrap) {
      const monthBuckets = [];
      const now = new Date();
      for (let offset=5; offset>=0; offset--) {
        const date = new Date(now.getFullYear(), now.getMonth()-offset, 1);
        monthBuckets.push({ key:`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`, label:date.toLocaleDateString(undefined,{month:'short'}), count:0 });
      }
      valid.forEach(repo => {
        if (!repo.pushed_at) return;
        const date = new Date(repo.pushed_at);
        const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
        const bucket = monthBuckets.find(item => item.key === key);
        if (bucket) bucket.count++;
      });
      const max = Math.max(1, ...monthBuckets.map(item=>item.count));
      activityWrap.innerHTML = monthBuckets.map(item => `<div class="eda-column"><div class="eda-column-value">${item.count}</div><div class="eda-column-track"><i style="--height:${Math.max(4,item.count/max*100)}%"></i></div><small>${item.label}</small></div>`).join('');
    }

    const licenseWrap = $('#eda-license-list');
    if (licenseWrap) {
      const entries = [...licenses.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
      licenseWrap.innerHTML = entries.length ? entries.map(([name,count]) => `<span><b>${escapeHtml(name)}</b><i>${count}</i></span>`).join('') : '<span>License metadata unavailable</span>';
    }
    renderBenchmarkDirectory(valid);
    renderRepoPulse(valid);
  }

  function renderBenchmarkDirectory(rows) {
    const wrap = $('#benchmark-directory');
    if (!wrap) return;
    const lookup = new Map((rows || []).map(repo => [String(repo.full_name || '').toLowerCase(), repo]));
    const resources = [
      { key:'QSBench/QSBench-Core-v1.0.0-demo', title:'QSBench Core', type:'SYNTHETIC DATASET', desc:'A public demo subset of synthetic quantum circuits for QML and circuit benchmarking. The QSBench organization describes the core demo as 2,000 circuits.', note:'Dataset terms: CC BY-NC 4.0 · check restrictions before commercial reuse.', url:'https://github.com/QSBench/QSBench-Core-v1.0.0-demo', tone:'purple' },
      { key:'GBisi/qsimbench', title:'QSimBench', type:'EXECUTION BENCHMARK', desc:'Precomputed quantum-circuit execution outcomes with algorithm, input-size, backend, and noise-model metadata.', note:'Repository license: AGPL-3.0 · linked as an external resource, not bundled.', url:'https://github.com/GBisi/qsimbench', tone:'blue' },
      { key:'unitaryfund/mitiq', title:'Mitiq', type:'ERROR MITIGATION', desc:'Open-source tooling for quantum error-mitigation methods across quantum programming frameworks.', note:'Live repository metadata is shown when available.', url:'https://github.com/unitaryfund/mitiq', tone:'mint' },
      { key:'Qiskit/qiskit-aer', title:'Qiskit Aer', type:'CIRCUIT SIMULATOR', desc:'High-performance quantum circuit simulation with configurable noise models for local experiments.', note:'Live repository metadata is shown when available.', url:'https://github.com/Qiskit/qiskit-aer', tone:'amber' }
    ];
    wrap.innerHTML = resources.map(item => {
      const repo = lookup.get(item.key.toLowerCase());
      const stars = repo ? `★ ${number(repo.stargazers_count || 0)}` : 'GitHub resource';
      const license = repo?.license?.spdx_id || item.note;
      return `<article class="benchmark-card ${item.tone}"><div class="benchmark-top"><span>${item.type}</span><i>↗</i></div><h3>${item.title}</h3><p>${item.desc}</p><div class="benchmark-meta"><b>${escapeHtml(stars)}</b><small>${escapeHtml(license)}</small></div><a href="${item.url}" target="_blank" rel="noopener">Open source ↗</a></article>`;
    }).join('');
  }

  function renderRepoPulse(rows) {
    const wrap = $('#repo-pulse-feed');
    if (!wrap) return;
    const latest = [...(rows || [])].filter(repo => repo.pushed_at).sort((a,b)=>new Date(b.pushed_at)-new Date(a.pushed_at)).slice(0,7);
    if (!latest.length) { wrap.innerHTML = '<div class="data-empty">Recent push signals will appear when repository metadata is available.</div>'; return; }
    wrap.innerHTML = latest.map(repo => {
      const r = repoDetails(repo);
      return `<a class="repo-pulse-row" href="${escapeHtml(r.url)}" target="_blank" rel="noopener"><span class="repo-pulse-mark">↗</span><span><b>${escapeHtml(r.full)}</b><small>${escapeHtml(r.description)}</small></span><time>${escapeHtml(formatFullDate(repo.pushed_at))}</time></a>`;
    }).join('');
  }

  function renderPublicationAnalytics(payload) {
    const works = Array.isArray(payload?.works) ? payload.works : [];
    state.paperRows = works;
    state.paperSource = works.length ? 'openalex' : 'offline';
    const cites = works.reduce((sum, work) => sum + Number(work.cited_by_count || 0), 0);
    const openAccess = works.filter(work => work.open_access?.is_oa === true).length;
    const years = new Map();
    works.forEach(work => {
      const year = String(work.publication_date || '').slice(0,4);
      if (/^20\d{2}$/.test(year)) years.set(year, (years.get(year) || 0) + 1);
    });
    setText('eda-paper-count', number(works.length));
    setText('eda-citation-sum', number(cites));
    setText('eda-open-access', works.length ? `${Math.round(openAccess/works.length*100)}%` : '—');
    setText('paper-source', works.length ? (payload.partial ? 'OPENALEX · PARTIAL SAMPLE' : 'OPENALEX · LIVE SAMPLE') : 'OPENALEX OFFLINE');
    setText('paper-scope-note', works.length ? `${works.length} records returned across ${payload.query_count || 0} keyword searches · sample, not a full literature census.` : 'OpenAlex did not return records. Research repository analytics remain available separately.');
    const yearWrap = $('#eda-publication-chart');
    if (yearWrap) {
      const currentYear = new Date().getFullYear();
      const yearsToShow = Array.from({length:6},(_,i)=>String(currentYear-5+i));
      const max = Math.max(1,...yearsToShow.map(year=>years.get(year)||0));
      yearWrap.innerHTML = yearsToShow.map(year=>`<div class="eda-column"><div class="eda-column-value">${years.get(year)||0}</div><div class="eda-column-track"><i style="--height:${Math.max(3,(years.get(year)||0)/max*100)}%"></i></div><small>${year.slice(2)}</small></div>`).join('');
    }
    const feed = $('#publication-feed');
    if (!feed) return;
    if (!works.length) { feed.innerHTML = '<div class="data-empty">Live publication records will appear when OpenAlex responds.</div>'; return; }
    feed.innerHTML = works.slice(0,7).map((work,index) => {
      const title = work.display_name || 'Untitled research work';
      const authors = (work.authorships || []).slice(0,2).map(item=>item.author?.display_name).filter(Boolean).join(', ');
      const source = work.primary_location?.source?.display_name || work.type || 'Research work';
      const doi = work.doi || work.id || '#';
      const url = doi.startsWith('http') ? doi : `https://doi.org/${doi}`;
      const oa = work.open_access?.is_oa === true ? '<i class="oa-mark">OPEN ACCESS</i>' : '';
      return `<article class="publication-row"><span class="publication-index">${String(index+1).padStart(2,'0')}</span><div class="publication-main"><a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(title)}</a><small>${escapeHtml(authors || 'Author details not supplied')} · ${escapeHtml(source)}</small></div><div class="publication-stats"><b>${number(work.cited_by_count || 0)}</b><small>CITATIONS</small>${oa}</div></article>`;
    }).join('');
  }

  async function loadResearchPapers() {
    const source = $('#paper-source');
    if (source) source.textContent = 'OPENALEX · SYNCING';
    try {
      const response = await fetchJson('/proxy/research/papers', {}, 24000);
      renderPublicationAnalytics(response);
    } catch (error) {
      console.warn('[ARES] OpenAlex research source unavailable:', error.message);
      renderPublicationAnalytics({ works: [], query_count: 0 });
      setText('paper-source', 'OPENALEX OFFLINE');
    }
  }

  function getCount(data, keys) {
    return firstNumber([data, data?.metrics, data?.counts, data?.kpis, data?.summary], keys);
  }

  async function loadEntangleCore() {
    const base = (cfg.entangleProxyBase && state.apiBase === cfg.entangleApiBase ? cfg.entangleProxyBase : state.apiBase).replace(/\/+$/, '');
    const jobs = await Promise.all([
      fetchJson(`${base}/health`).catch(() => null),
      fetchJson(`${base}/dashboard/stats`).catch(() => null),
      fetchJson(`${base}/stats`).catch(() => null),
      fetchJson(`${base}/repositories?page=1&limit=10`).catch(() => null),
      fetchJson(`${base}/organizations?page=1&limit=8`).catch(() => null),
      fetchJson(`${base}/users?page=1&limit=8`).catch(() => null),
      fetchJson(`${base}/network/contributors`).catch(() => null)
    ]);
    const [health, dashboard, stats, repos, orgs, users, networkGraph] = jobs;
    if (![health, dashboard, stats, repos, orgs, users].some(Boolean)) throw new Error('Entangle Core API did not respond');
    const d = unwrap(dashboard) || {};
    const b = unwrap(stats) || {};
    const h = unwrap(health) || {};
    const repoRows = findArray(unwrap(repos), ['repositories', 'items', 'results', 'data']);
    const orgRows = findArray(unwrap(orgs), ['organizations', 'items', 'results', 'data']);
    const devRows = findArray(unwrap(users), ['users', 'developers', 'contributors', 'items', 'results', 'data']);
    const repoCount = getCount(d, ['repositories', 'total_repositories', 'totalRepositories', 'totalRepos', 'total_repos', 'repos', 'counts.repositories', 'kpis.repositories'])
      ?? getCount(b, ['repositories', 'total_repositories', 'totalRepositories', 'totalRepos', 'repos']);
    const orgCount = getCount(d, ['organizations', 'total_organizations', 'totalOrganizations', 'totalOrgs', 'orgs', 'counts.organizations', 'kpis.organizations'])
      ?? getCount(b, ['organizations', 'total_organizations', 'totalOrganizations', 'totalOrgs', 'orgs']);
    const userCount = getCount(d, ['users', 'developers', 'total_users', 'total_developers', 'totalUsers', 'totalDevelopers', 'counts.users', 'kpis.users'])
      ?? getCount(b, ['users', 'developers', 'total_users', 'total_developers']);
    const hasUsefulData = repoRows.length || orgRows.length || devRows.length || repoCount !== null || orgCount !== null || userCount !== null;
    if (!hasUsefulData) throw new Error('Entangle API is responding but returned no usable dashboard data');
    return { source: 'ENTANGLE CORE LIVE', repoRows, orgRows, devRows, repoCount, orgCount, userCount, networkGraph, health: h };
  }

  async function loadGithubFallback() {
    const base = cfg.githubApiBase.replace(/\/+$/, '');
    try {
      const curated = await fetchJson(`${base}/curated`);
      const payload = unwrap(curated) || {};
      const repoRows = findArray(payload, ['repositories', 'items', 'results']);
      const orgRows = findArray(payload, ['organizations', 'items', 'orgs']);
      const devRows = findArray(payload, ['developers', 'users', 'contributors']);
      if (repoRows.length) return {
        source: 'GITHUB REST · CURATED QUANTUM PROJECTS', repoRows, orgRows, devRows,
        repoCount: Number(payload.tracked_project_count ?? payload.total_count ?? repoRows.length),
        orgCount: Number(payload.summary?.organizations ?? orgRows.length),
        userCount: Number(payload.summary?.contributor_sample ?? devRows.length)
      };
    } catch (error) { console.warn('[ARES] Curated GitHub index unavailable:', error.message); }
    const route = (kind, perPage) => `${base}/${kind}?per_page=${perPage}`;
    const [repos, orgs, developers] = await Promise.all([
      fetchJson(route('repositories', 10)), fetchJson(route('organizations', 8)), fetchJson(route('developers', 8))
    ]);
    const repoRows = findArray(repos, ['items', 'repositories', 'results']);
    const orgRows = findArray(orgs, ['items', 'organizations', 'results']);
    const devRows = findArray(developers, ['items', 'users', 'developers', 'results']);
    if (!repoRows.length && !orgRows.length && !devRows.length) throw new Error('GitHub Search API returned no Quantum matches');
    return { source: 'GITHUB SEARCH API LIVE', repoRows, orgRows, devRows,
      repoCount: Number.isFinite(repos.total_count) ? repos.total_count : repoRows.length,
      orgCount: Number.isFinite(orgs.total_count) ? orgs.total_count : orgRows.length,
      userCount: Number.isFinite(developers.total_count) ? developers.total_count : devRows.length };
  }

  async function loadEntangle() {
    setSourceStatus('pending', 'QUANTUM DATA · SYNCING');
    const refresh = $('#refresh-all');
    refresh?.classList.add('is-refreshing');
    try {
      let data;
      let coreError = null;
      try { data = await loadEntangleCore(); }
      catch (error) { coreError = error; }

      // Always merge the curated GitHub index with Entangle's analytics page.
      // This creates a broader project sample even when Entangle itself is healthy.
      try {
        const github = await loadGithubFallback();
        if (data) {
          const merged = new Map();
          [...(data.repoRows || []), ...(github.repoRows || [])].forEach(repo => {
            const full = String(repo.full_name || repo.fullName || `${repo.owner?.login || repo.owner || ''}/${repo.name || ''}`).toLowerCase();
            if (!full || full === '/') return;
            const previous = merged.get(full) || {};
            merged.set(full, { ...previous, ...repo, license: repo.license || previous.license, pushed_at: repo.pushed_at || previous.pushed_at, stargazers_count: repo.stargazers_count ?? previous.stargazers_count });
          });
          const mergePeople = (a, b, key) => [...new Map([...(a || []), ...(b || [])].map(item => [String(item[key] || item.login || item.name || ''), item])).values()].filter(item => item && (item.login || item.name));
          data = {
            ...data,
            source: coreError ? 'GITHUB CURATED · ENTANGLE CORE PARTIAL' : 'ENTANGLE CORE + GITHUB CURATED',
            repoRows: [...merged.values()],
            orgRows: mergePeople(data.orgRows, github.orgRows, 'login'),
            devRows: mergePeople(data.devRows, github.devRows, 'login'),
            repoCount: data.repoCount ?? github.repoCount,
            orgCount: data.orgCount ?? github.orgCount,
            userCount: data.userCount ?? github.userCount
          };
        } else data = github;
      } catch (githubError) {
        if (!data) throw new Error(`${coreError?.message || 'Entangle offline'}; ${githubError.message}`);
      }

      state.repoRows = data.repoRows || []; state.orgRows = data.orgRows || []; state.devRows = data.devRows || []; state.dataSource = data.source;
      renderDisciplineCounts(state.repoRows);
      renderEdaDashboard(state.repoRows);
      if ($('#universe-signal-source')) $('#universe-signal-source').textContent = data.source.includes('GITHUB') ? 'GITHUB LIVE' : 'ENTANGLE LIVE';
      if (data.repoCount !== null && data.repoCount !== undefined) updateMetric('metric-repos', data.repoCount, data.source.includes('ENTANGLE') ? 'Entangle Core live' : 'GitHub live search');
      if (data.orgCount !== null && data.orgCount !== undefined) updateMetric('metric-orgs', data.orgCount);
      if (data.userCount !== null && data.userCount !== undefined) updateMetric('metric-users', data.userCount);
      displayRepositories(data.repoRows, data.source.includes('GITHUB') ? 'GITHUB LIVE' : 'ENTANGLE LIVE');
      displayResearchCards(data.repoRows);
      displayOrganizations(data.orgRows);
      displayDevelopers(data.devRows);
      displayTechnologySignals(data.repoRows);
      renderQuantumResearchFeed(data.repoRows);
      renderDisciplineCounts(data.repoRows);
      updateLiveTicker();
      selectDiscipline(state.selectedDiscipline);
      if (!renderEntangleGraph(data.networkGraph)) {
        if ($('#network-source')) $('#network-source').textContent = 'ILLUSTRATIVE PREVIEW';
        if ($('#network-disclaimer')) $('#network-disclaimer').textContent = 'The map uses the Entangle Core contributor graph when available. Otherwise, its fallback layout is illustrative and is not presented as measured collaboration data. Developer profiles below are fetched from GitHub.';
      }

      const collectionsPartial = !data.repoRows.length || !data.orgRows.length || !data.devRows.length;
      const partial = data.source.includes('GITHUB') && (Boolean(coreError) || data.source.includes('PARTIAL')) || (data.source.includes('ENTANGLE') && collectionsPartial);
      setSourceStatus(partial ? 'partial' : 'online', partial ? `${data.source} · PARTIAL COLLECTIONS` : data.source);
      const note = $('#data-source-note');
      if (note) note.textContent = data.source.includes('ENTANGLE') && data.source.includes('GITHUB')
        ? 'Combined live index: Entangle ecosystem analytics enriched with a curated GitHub REST project sample. OpenAlex publication data loads independently.'
        : data.source.includes('GITHUB')
          ? 'Live quantum project metadata from GitHub REST. Entangle Core analytics will be merged when reachable.'
          : 'Live indexed ecosystem data from Entangle Core.';
      const tableNote = $('.table-note');
      if (tableNote) tableNote.textContent = data.source.includes('GITHUB')
        ? 'Repository metadata is merged from Entangle Core and the curated GitHub REST index. This is a tracked sample, not a complete census.'
        : 'Repository statistics are served by Entangle Core.';
      return true;
    } catch (err) {
      console.warn('[ARES] Quantum data sources unavailable:', err.message);
      setSourceStatus('offline', 'GITHUB + ENTANGLE DATA OFFLINE');
      if ($('#metric-repos-state')) $('#metric-repos-state').textContent = 'Data source offline';
      if ($('#repo-source')) $('#repo-source').textContent = 'SOURCE OFFLINE';
      displayRepositories([], 'SOURCE OFFLINE');
      displayResearchCards([]);
      displayOrganizations([]);
      displayDevelopers([]);
      displayTechnologySignals([]);
      state.repoRows = []; state.orgRows = []; state.devRows = []; state.dataSource = 'offline';
      renderDisciplineCounts([]); renderEdaDashboard([]); renderQuantumResearchFeed([]); updateLiveTicker(); selectDiscipline(state.selectedDiscipline);
      if ($('#network-source')) $('#network-source').textContent = 'ILLUSTRATIVE PREVIEW';
      if ($('#network-disclaimer')) $('#network-disclaimer').textContent = 'No live collaboration graph was returned. This fallback map is illustrative only; live developer profiles will appear when GitHub Search API is available.';
      const note = $('#data-source-note');
      if (note) note.textContent = `Live data could not be loaded: ${err.message}. Check internet, API status, or GitHub rate limits.`;
      toast('Quantum data sources are offline. See source status for details.');
      return false;
    } finally {
      refresh?.classList.remove('is-refreshing');
    }
  }

  function renderQuantumResearchFeed(rows) {
    const wrap = $('#universe-research-feed');
    if (!wrap) return;
    if (!rows?.length) {
      wrap.innerHTML = '<div class="data-empty">Research feed is waiting for GitHub / Entangle data. The Elysium block monitor remains available independently.</div>';
      return;
    }
    const latest = [...rows].sort((a, b) => new Date(b.updated_at || b.pushed_at || 0) - new Date(a.updated_at || a.pushed_at || 0)).slice(0, 5);
    wrap.innerHTML = latest.map((repo, index) => {
      const r = repoDetails(repo);
      return `<a class="research-feed-item" href="${escapeHtml(r.url)}" target="_blank" rel="noopener"><span class="feed-index">0${index + 1}</span><span class="feed-project"><b>${escapeHtml(r.full)}</b><small>${escapeHtml(r.description)}</small></span><span class="feed-date">${escapeHtml(formatDate(r.updated))}</span><i>↗</i></a>`;
    }).join('');
  }

  function updateLiveTicker() {
    const track = $('#live-ticker');
    if (!track) return;
    const items = [];
    (state.repoRows || []).slice(0, 5).forEach(repo => {
      const r = repoDetails(repo);
      items.push(`<span><i class="ticker-dot research"></i> RESEARCH INDEX · ${escapeHtml(r.full)} · UPDATED ${escapeHtml(formatDate(r.updated))}</span>`);
    });
    if (state.lastBlockDetail) {
      const txCount = Array.isArray(state.lastBlockDetail.transactions) ? state.lastBlockDetail.transactions.length : 0;
      items.push(`<span><i class="ticker-dot chain"></i> ELYSIUM MAINNET · BLOCK #${number(state.lastBlock)} · ${number(txCount)} TX IN HEAD</span>`);
    }
    if (!items.length) items.push('<span><i class="ticker-dot offline"></i> WAITING FOR LIVE RESEARCH AND MAINNET SIGNALS</span>');
    const line = items.join('<b class="ticker-separator">✦</b>');
    track.innerHTML = line + '<b class="ticker-separator">✦</b>' + line;
  }

  function renderBlockObservations() {
    const wrap = $('#block-observations');
    if (!wrap) return;
    if (!state.blockHistory.length) {
      wrap.innerHTML = '<span class="observation-empty">Waiting for a verified block observation…</span>';
      return;
    }
    wrap.innerHTML = state.blockHistory.slice(-6).reverse().map(item => `<span class="block-observation"><i></i><b>#${number(item.number)}</b><small>${item.txCount} TX · ${new Date(item.timestamp * 1000).toLocaleTimeString()}</small></span>`).join('');
  }

  function parseHex(value) {
    if (typeof value === 'string' && /^0x[0-9a-f]+$/i.test(value)) return Number.parseInt(value, 16);
    return Number(value);
  }

  function formatCompact(value) {
    if (!Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(value);
  }

  function setText(id, value) { const el = $(`#${id}`); if (el) el.textContent = value; }

  async function rpc(method, params = []) {
    const endpoint = cfg.elysiumRpcProxy && state.rpcUrl === cfg.elysiumRpc ? cfg.elysiumRpcProxy : state.rpcUrl;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
      signal: AbortSignal.timeout(15000)
    });
    const text = await response.text();
    let result;
    try { result = text ? JSON.parse(text) : {}; } catch { throw new Error(`RPC returned invalid JSON (HTTP ${response.status})`); }
    if (!response.ok) throw new Error(result?.error || result?.message || `RPC HTTP ${response.status}`);
    if (result?.error) throw new Error(result.error.message || 'JSON-RPC error');
    state.rpcProvider = response.headers.get('X-Ares-Rpc-Provider') || 'Configured RPC endpoint';
    return result;
  }

  async function loadElysium() {
    setChainStatus('pending', 'Checking Elysium Mainnet · 99901');
    const started = performance.now();
    try {
      // Verify network identity and read the head block from the same configured RPC.
      const [chainResult, latestResult] = await Promise.all([
        rpc('eth_chainId'), rpc('eth_getBlockByNumber', ['latest', false])
      ]);
      const rpcLatency = Math.round(performance.now() - started);
      const chainHex = chainResult?.result;
      const chainId = typeof chainHex === 'string' ? parseInt(chainHex, 16) : Number(chainHex);
      if (chainId !== cfg.elysiumChainId) throw new Error(`Wrong network returned chain ID ${chainId}; expected 99901`);
      const block = latestResult?.result;
      if (!block || !block.number) throw new Error('RPC did not return the latest block object');
      const blockNumber = parseHex(block.number);
      const timestamp = parseHex(block.timestamp);
      const gasUsed = parseHex(block.gasUsed);
      const gasLimit = parseHex(block.gasLimit);
      const txCount = Array.isArray(block.transactions) ? block.transactions.length : null;
      if (![blockNumber, timestamp].every(Number.isFinite)) throw new Error('Latest block contains invalid number or timestamp fields');

      let blockTimeSeconds = null;
      if (blockNumber > 0) {
        try {
          const previousResult = await rpc('eth_getBlockByNumber', [`0x${(blockNumber - 1).toString(16)}`, false]);
          const previousTime = parseHex(previousResult?.result?.timestamp);
          if (Number.isFinite(previousTime) && timestamp > previousTime) blockTimeSeconds = timestamp - previousTime;
        } catch (previousError) { console.info('[ARES] Previous block timestamp unavailable:', previousError.message); }
      }

      state.lastBlock = blockNumber;
      state.lastBlockDetail = block;
      state.latency = rpcLatency;
      const gasRatio = gasLimit > 0 ? (gasUsed / gasLimit) * 100 : null;
      setText('metric-block', number(blockNumber));
      setText('metric-txs', txCount == null ? '—' : number(txCount));
      setText('metric-gas', gasRatio == null ? '—' : `${gasRatio.toFixed(1)}%`);
      setText('metric-rpc', `${state.latency} ms`);
      setText('chain-block-small', number(blockNumber));
      setText('chain-block-large', number(blockNumber));
      setText('side-chain-block', `Block ${number(blockNumber)}`);
      setText('rpc-latency', `${state.latency} ms`);
      setText('rpc-checked', new Date().toLocaleTimeString());
      setText('chain-last-updated', `UPDATED ${new Date().toLocaleTimeString()}`);
      setText('metric-chain-state', 'Mainnet verified');
      setText('metric-txs-state', 'Latest block payload');
      setText('metric-gas-state', gasLimit > 0 ? `${formatCompact(gasUsed)} / ${formatCompact(gasLimit)} gas` : 'Gas limit not returned');
      setText('metric-rpc-state', 'Read-only JSON-RPC');
      setText('chain-block-time', blockTimeSeconds == null ? '—' : `${blockTimeSeconds.toFixed(2)} s`);
      setText('chain-block-time-utc', new Date(timestamp * 1000).toLocaleTimeString());
      setText('chain-gas-detail', gasLimit > 0 ? `${formatCompact(gasUsed)} / ${formatCompact(gasLimit)}` : '—');
      setText('chain-provider-short', state.rpcProvider || 'Configured RPC');
      setText('universe-block-stat', `#${number(blockNumber)}`);
      const provider = $('#rpc-provider');
      if (provider) provider.textContent = `${state.rpcProvider || 'Configured RPC endpoint'} · read-only`;
      if (!state.blockHistory.length || state.blockHistory[state.blockHistory.length - 1].number !== blockNumber) {
        state.blockHistory.push({ number: blockNumber, txCount: txCount == null ? 0 : txCount, timestamp });
        if (state.blockHistory.length > 12) state.blockHistory.shift();
        renderBlockObservations();
      }
      const badge = $('#chain-live-badge');
      if (badge) { badge.classList.add('online'); badge.innerHTML = '<i></i> LIVE MAINNET · VERIFIED'; }
      const lastBlockText = $('#chain-foot');
      if (lastBlockText) lastBlockText.textContent = `Live block #${number(blockNumber)} · ${txCount == null ? 'transaction count unavailable' : `${number(txCount)} transactions`} · ${state.latency} ms`;
      setChainStatus('online', `Mainnet verified · block ${number(blockNumber)} · ${state.latency} ms`);
      updateLiveTicker();
      return true;
    } catch (err) {
      console.warn('[ARES] Elysium RPC check failed:', err.message);
      state.lastBlock = null; state.lastBlockDetail = null;
      setChainStatus('offline', `${err.message}. Check the RPC endpoint or provider settings.`);
      ['metric-block','metric-txs','metric-gas','metric-rpc','chain-block-small','chain-block-large','rpc-latency','chain-block-time','chain-block-time-utc','chain-gas-detail','chain-provider-short','universe-block-stat'].forEach(id => setText(id, '—'));
      ['metric-chain-state','metric-txs-state','metric-gas-state','metric-rpc-state'].forEach(id => setText(id, 'RPC unavailable'));
      setText('rpc-checked', new Date().toLocaleTimeString());
      setText('chain-last-updated', 'RPC CONNECTION FAILED');
      setText('side-chain-block', 'Block unavailable');
      const badge = $('#chain-live-badge');
      if (badge) { badge.classList.remove('online'); badge.classList.add('offline'); badge.innerHTML = '<i></i> RPC UNAVAILABLE'; }
      const note = $('#chain-foot');
      if (note) note.textContent = err.message;
      updateLiveTicker();
      return false;
    }
  }

  async function addElysium() {
    if (!window.ethereum?.request) { toast('No EVM wallet detected. Install MetaMask or Rabby first.'); return; }
    try {
      await window.ethereum.request({ method: 'wallet_addEthereumChain', params: [{
        chainId: cfg.elysiumChainHex,
        chainName: 'Elysium Mainnet',
        nativeCurrency: cfg.elysiumNativeCurrency,
        rpcUrls: [cfg.elysiumPublicRpc],
        blockExplorerUrls: [cfg.elysiumExplorer]
      }] });
      toast('Elysium Mainnet (99901) added to your wallet.');
    } catch (err) {
      toast(err.code === 4001 ? 'Wallet request was rejected.' : `Wallet error: ${err.message || 'Unable to add network'}`);
    }
  }

  function switchView(view) {
    const target = $(`#view-${view}`);
    if (!target) return;
    $$('.view').forEach(el => el.classList.toggle('active', el === target));
    $$('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
    const label = $('.nav-item.active span:nth-child(2)')?.textContent || 'Overview';
    $('#crumb-current').textContent = label;
    history.replaceState(null, '', `#${view}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (view === 'elysium') loadElysium();
    if (view === 'research' && !$('#research-grid .research-card')) loadEntangle();
  }

  function setupQuantumCanvas(canvas, mode = 'overview') {
    if (!canvas || canvas.dataset.initialized === '1') return;
    canvas.dataset.initialized = '1';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = 0, height = 0, frame = 0, raf = 0;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const particleCount = mode === 'universe' ? 96 : 52;
    const particles = Array.from({ length: particleCount }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: .12 + Math.random() * .42,
      speed: (.00012 + Math.random() * .00042) * (Math.random() > .5 ? 1 : -1),
      size: .5 + Math.random() * 1.7,
      alpha: .25 + Math.random() * .65,
      orbit: Math.random() > .5 ? 0 : 1
    }));
    const stars = Array.from({ length: mode === 'universe' ? 85 : 48 }, () => ({ x: Math.random(), y: Math.random(), r: .4 + Math.random() * 1.1, a: .15 + Math.random() * .55, p: Math.random() * 6.28 }));
    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width; height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.65);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    const palette = ['#b79cff', '#83d7f0', '#e7a3ce', '#77e7c3'];
    function draw() {
      if (!width || !height) { raf = requestAnimationFrame(draw); return; }
      frame += reduced ? .25 : 1;
      ctx.clearRect(0, 0, width, height);
      if (mode === 'overview') {
        const map = canvas.closest('.discipline-map');
        const centerEl = map?.querySelector('.discipline-center');
        const nodeEls = [...(map?.querySelectorAll('.discipline-node') || [])];
        const canvasRect = canvas.getBoundingClientRect();
        const getPoint = el => {
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2 - canvasRect.left, y: r.top + r.height / 2 - canvasRect.top, el, key: el.dataset.discipline };
        };
        const core = centerEl ? getPoint(centerEl) : { x: width / 2, y: height / 2 };
        const nodes = nodeEls.map(getPoint);
        const hovered = nodeEls.find(el => el.matches(':hover') || el === document.activeElement)?.dataset.discipline || null;
        const palette = ['#9f91d4', '#78a8c9', '#69bda8', '#c596ae', '#9cacc1'];

        // Faint inter-node topology: each domain is linked to its neighbors and to the Ares core.
        const edges = [];
        nodes.forEach((node, idx) => {
          edges.push({ a: core, b: node, index: idx, primary: true });
          if (nodes.length > 2) edges.push({ a: node, b: nodes[(idx + 1) % nodes.length], index: idx, primary: false });
        });
        edges.forEach(edge => {
          const active = !hovered || edge.a.key === hovered || edge.b.key === hovered ||
            (edge.primary && edge.b.key === hovered);
          const ax = edge.a.x, ay = edge.a.y, bx = edge.b.x, by = edge.b.y;
          const dx = bx - ax, dy = by - ay;
          const bend = edge.primary ? (edge.index % 2 ? -1 : 1) * Math.min(20, Math.abs(dx) * .035) : 0;
          const mx = (ax + bx) / 2 - (dy / Math.max(1, Math.hypot(dx, dy))) * bend;
          const my = (ay + by) / 2 + (dx / Math.max(1, Math.hypot(dx, dy))) * bend;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by);
          ctx.setLineDash(edge.primary ? [3, 6] : [1, 8]);
          ctx.lineDashOffset = -frame * (edge.primary ? .18 : .08);
          ctx.strokeStyle = active ? (edge.primary ? 'rgba(116,151,162,.34)' : 'rgba(151,164,170,.15)') : 'rgba(130,145,151,.055)';
          ctx.lineWidth = edge.primary ? 1.15 : .7;
          ctx.stroke(); ctx.setLineDash([]);

          // Two-way signal packets travelling along each active connection.
          const packets = edge.primary ? 2 : 1;
          for (let packet = 0; packet < packets; packet++) {
            const t = (frame * (edge.primary ? .0032 : .0018) + edge.index * .173 + packet * .5) % 1;
            const inv = packet % 2 === 1;
            const pt = inv ? 1 - t : t;
            const mt = 1 - pt;
            const x = mt * mt * ax + 2 * mt * pt * mx + pt * pt * bx;
            const y = mt * mt * ay + 2 * mt * pt * my + pt * pt * by;
            const col = palette[edge.index % palette.length];
            const glow = ctx.createRadialGradient(x, y, 0, x, y, active ? 12 : 7);
            glow.addColorStop(0, active ? col + 'ee' : 'rgba(160,170,174,.45)');
            glow.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, active ? 12 : 7, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = active ? col : '#c4c9ca'; ctx.globalAlpha = active ? .92 : .24;
            ctx.beginPath(); ctx.arc(x, y, active ? 2.15 : 1.35, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          }
        });

        // Soft signal halos around the Ares core and connected disciplines.
        [core, ...nodes].forEach((point, idx) => {
          const active = !hovered || point.key === hovered || idx === 0;
          const pulse = .5 + .5 * Math.sin(frame * .035 + idx * 1.3);
          const radius = idx === 0 ? 34 + pulse * 8 : 13 + pulse * 5;
          const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
          glow.addColorStop(0, idx === 0 ? 'rgba(155,183,190,.12)' : (palette[(idx - 1) % palette.length] + (active ? '30' : '0a')));
          glow.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(point.x, point.y, radius, 0, Math.PI * 2); ctx.fill();
          if (point.el) point.el.classList.toggle('network-dimmed', !!hovered && !active);
        });

        raf = requestAnimationFrame(draw);
        return;
      }
      const cx = width * .5, cy = height * .5;
      const scale = Math.min(width, height);
      stars.forEach(star => {
        const pulse = .45 + .45 * Math.sin(frame * .018 + star.p);
        ctx.beginPath(); ctx.fillStyle = `rgba(216,205,255,${star.a * pulse})`;
        ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2); ctx.fill();
      });
      // Layered elliptical orbital lanes.
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((frame * (i % 2 ? -.0008 : .00065)) + i * .48);
        ctx.beginPath(); ctx.ellipse(0, 0, scale * (.24 + i * .085), scale * (.09 + i * .028), 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(173,151,255,${.10 + (i % 2) * .045})`; ctx.lineWidth = 1; ctx.setLineDash(i % 2 ? [2, 7] : [5, 8]); ctx.stroke(); ctx.restore();
      }
      const pointPositions = [];
      particles.forEach((particle, i) => {
        const angle = particle.angle + frame * particle.speed * (reduced ? .2 : 1);
        const rx = scale * particle.radius * (particle.orbit ? 1.22 : .87);
        const ry = scale * particle.radius * (particle.orbit ? .53 : .36);
        const x = cx + Math.cos(angle) * rx;
        const y = cy + Math.sin(angle) * ry;
        pointPositions.push({ x, y, color: palette[i % palette.length] });
      });
      // Connections and moving signal particles.
      const stride = mode === 'universe' ? 9 : 12;
      for (let i = 0; i < pointPositions.length; i += stride) {
        const a = pointPositions[i], b = pointPositions[(i + stride * 2) % pointPositions.length];
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(170,154,255,.13)'; ctx.lineWidth = .7; ctx.stroke();
      }
      pointPositions.forEach((p, i) => {
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9);
        glow.addColorStop(0, 'rgba(225,219,255,.95)'); glow.addColorStop(.25, p.color + 'aa'); glow.addColorStop(1, p.color + '00');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.color; ctx.globalAlpha = .55 + .4 * Math.sin(frame * .028 + i); ctx.beginPath(); ctx.arc(p.x, p.y, .9 + (i % 3) * .4, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      });
      // Luminous central quantum core.
      const pulse = 1 + Math.sin(frame * .025) * .045;
      const coreRadius = scale * (mode === 'universe' ? .105 : .09) * pulse;
      const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreRadius * 2.6);
      glow.addColorStop(0, 'rgba(239,229,255,.96)'); glow.addColorStop(.18, 'rgba(172,143,255,.58)'); glow.addColorStop(.56, 'rgba(109,89,210,.20)'); glow.addColorStop(1, 'rgba(109,89,210,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, coreRadius * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2); ctx.fillStyle = 'rgba(30,24,53,.52)'; ctx.fill();
      ctx.strokeStyle = 'rgba(215,195,255,.58)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, coreRadius * 1.52, frame * .005, frame * .005 + Math.PI * 1.35); ctx.strokeStyle = 'rgba(130,222,238,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
      // Signal sweep across the field.
      const sweep = ((frame * .0018) % 1) * (width + height) - height * .5;
      ctx.beginPath(); ctx.moveTo(sweep, 0); ctx.lineTo(sweep - height * .22, height);
      ctx.strokeStyle = 'rgba(173,151,255,.075)'; ctx.lineWidth = 16; ctx.stroke();
      if (frame % (mode === 'universe' ? 60 : 90) < 1) {
        canvas.dispatchEvent(new CustomEvent('ares:field-pulse', { bubbles: false, detail: { frame } }));
      }
      raf = requestAnimationFrame(draw);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!raf) { resize(); raf = requestAnimationFrame(draw); }
    });
    raf = requestAnimationFrame(draw);
  }

  function setupQuantumVisuals() {
    setupQuantumCanvas($('#discipline-canvas'), 'overview');
    setupQuantumCanvas($('#universe-field-canvas'), 'universe');
    $$('.discipline-node, .universe-node').forEach(node => node.addEventListener('click', () => {
      const key = node.dataset.discipline;
      if (node.classList.contains('discipline-node')) switchView('universe');
      selectDiscipline(key);
    }));
    $('#universe-related-projects')?.addEventListener('click', event => event.stopPropagation());
    selectDiscipline(state.selectedDiscipline);
  }

  function setupOrb() {
    if (!window.J?.Orb) return;
    try {
      const ember = [[248, 105, 81], [205, 120, 82], [151, 114, 255], [91, 190, 221]];
      const orb = J.Orb($('#hero-orb'), { energy: 1.35, size: .35, rings: true, cols: ember });
      J.Orb($('#side-orb'), { energy: .9, size: .33, rings: true, cols: ember });
      $('#hero-orb-wrap')?.addEventListener('mouseenter', () => { orb.energy = 2.45; });
      $('#hero-orb-wrap')?.addEventListener('mouseleave', () => { orb.energy = 1.25; });
    } catch (err) { console.warn('Aurora quantum sphere could not initialize', err); }
  }

  function setupIntro() {
    const intro = $('#intro-screen');
    if (!intro) return;
    const particleLayer = $('#intro-particles');
    if (particleLayer) {
      for (let i = 0; i < 42; i++) {
        const particle = document.createElement('i');
        particle.style.setProperty('--x', `${Math.random() * 100}%`);
        particle.style.setProperty('--y', `${Math.random() * 100}%`);
        particle.style.setProperty('--delay', `${Math.random() * -18}s`);
        particle.style.setProperty('--duration', `${10 + Math.random() * 16}s`);
        particle.style.setProperty('--size', `${1 + Math.random() * 2.2}px`);
        particleLayer.appendChild(particle);
      }
    }
    const finish = () => {
      try { sessionStorage.setItem('ares-quantum-intro-seen-v076', '1'); } catch { /* storage may be disabled */ }
      document.body.classList.remove('intro-pending');
      intro.classList.add('intro-exit');
      setTimeout(() => intro.remove(), 900);
    };
    let alreadySeen = false;
    try { alreadySeen = sessionStorage.getItem('ares-quantum-intro-seen-v076') === '1'; } catch { /* ignore */ }
    if (alreadySeen) {
      intro.remove();
      document.body.classList.remove('intro-pending');
      return;
    }
    $('#enter-platform')?.addEventListener('click', finish);
    $('#skip-intro')?.addEventListener('click', finish);
    document.addEventListener('keydown', event => { if (event.key === 'Enter' && document.body.classList.contains('intro-pending')) finish(); }, { once: true });
  }

  function observeReveal() {
    const cards = $$('.reveal-card:not(.in-view)');
    if (!('IntersectionObserver' in window)) { cards.forEach(card => card.classList.add('in-view')); return; }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('in-view'); observer.unobserve(entry.target); }
      });
    }, { threshold: .08 });
    cards.forEach(card => observer.observe(card));
  }

  function setupSearch() {
    $('#repo-search')?.addEventListener('input', event => {
      const query = event.target.value.trim().toLowerCase();
      $$('.research-card').forEach(card => card.style.display = card.textContent.toLowerCase().includes(query) ? '' : 'none');
    });
    $$('.filter-pill').forEach(pill => pill.addEventListener('click', () => {
      $$('.filter-pill').forEach(item => item.classList.toggle('active', item === pill));
      const tag = pill.textContent.trim().toLowerCase();
      $$('.research-card').forEach(card => {
        const text = card.textContent.toLowerCase();
        const show = tag.startsWith('all') || text.includes(tag.replace('quantum ', '').replace(' disciplines', ''));
        card.style.display = show ? '' : 'none';
      });
    }));
  }

  function setupSettings() {
    const dialog = $('#settings-dialog');
    $('#api-url-input').value = state.apiBase;
    $('#rpc-url-input').value = state.rpcUrl;
    $('#source-status').addEventListener('click', () => {
      $('#api-url-input').value = state.apiBase;
      $('#rpc-url-input').value = state.rpcUrl;
      dialog.showModal();
    });
    $('#save-settings').addEventListener('click', async () => {
      const api = $('#api-url-input').value.trim().replace(/\/+$/, '');
      const rpcUrl = $('#rpc-url-input').value.trim();
      if (!/^https?:\/\//i.test(api) || !/^https?:\/\//i.test(rpcUrl)) { toast('Enter valid HTTP or HTTPS URLs.'); return; }
      state.apiBase = api;
      state.rpcUrl = rpcUrl;
      try {
        localStorage.setItem('ares-api-base', api);
        localStorage.setItem('ares-elysium-rpc', rpcUrl);
      } catch { /* reconnect still works when persistent storage is disabled */ }
      dialog.close();
      toast('Connection settings saved. Reconnecting…');
      await Promise.all([loadEntangle(), loadElysium(), loadResearchPapers()]);
    });
    $('#reset-settings').addEventListener('click', () => {
      state.apiBase = cfg.entangleApiBase;
      state.rpcUrl = cfg.elysiumRpc;
      $('#api-url-input').value = state.apiBase;
      $('#rpc-url-input').value = state.rpcUrl;
      try {
        localStorage.removeItem('ares-api-base');
        localStorage.removeItem('ares-elysium-rpc');
      } catch { /* ignore unavailable storage */ }
      toast('Default connection settings restored.');
      Promise.all([loadEntangle(), loadElysium(), loadResearchPapers()]);
    });
  }

  function bindEvents() {
    $$('.nav-item').forEach(button => button.addEventListener('click', () => switchView(button.dataset.view)));
    $$('[data-go]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.go)));
    $('#refresh-all').addEventListener('click', async () => {
      toast('Refreshing Quantum and Elysium sources…');
      await Promise.all([loadEntangle(), loadElysium(), loadResearchPapers()]);
    });
    $('#research-refresh').addEventListener('click', async () => { await loadEntangle(); toast('Quantum research sources refreshed.'); });
    $('#refresh-chain').addEventListener('click', loadElysium);
    $('#add-elysium').addEventListener('click', addElysium);
    $('#add-chain-inline').addEventListener('click', addElysium);
    $('#add-chain-page').addEventListener('click', addElysium);
    $('#theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'silver-night' ? 'silver' : 'silver-night';
      document.documentElement.dataset.theme = next;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'silver' ? '#F4F5F6' : '#17191C');
      toast(`${next === 'silver' ? 'Monochrome Silver' : 'Graphite Silver'} theme enabled.`);
    });
    window.addEventListener('keydown', event => {
      if (event.target.matches('input,textarea')) return;
      if (/^[1-7]$/.test(event.key)) {
        const keys = ['overview', 'research', 'universe', 'organizations', 'developers', 'elysium', 'registry'];
        switchView(keys[Number(event.key) - 1]);
      }
      if (event.key.toLowerCase() === 'r' && !event.ctrlKey && !event.metaKey) Promise.all([loadEntangle(), loadElysium(), loadResearchPapers()]);
    });
    setupSearch();
    setupSettings();
  }

  async function init() {
    try {
      state.apiBase = localStorage.getItem('ares-api-base') || state.apiBase;
      state.rpcUrl = localStorage.getItem('ares-elysium-rpc') || state.rpcUrl;
    } catch { /* private mode can disable storage */ }
    $('#api-url-input').value = state.apiBase;
    $('#rpc-url-input').value = state.rpcUrl;
    const hash = location.hash.replace('#', '');
    if (hash && $(`#view-${hash}`)) switchView(hash);
    setupIntro();
    setupOrb();
    setupQuantumVisuals();
    bindEvents();
    observeReveal();
    const clock = () => { $('#local-clock').textContent = new Date().toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase() + ' · LIVE'; };
    clock();
    setInterval(clock, 60000);
    await Promise.all([loadEntangle(), loadElysium(), loadResearchPapers()]);
    setInterval(loadElysium, 10000);
    setInterval(loadEntangle, 300000);
    setInterval(loadResearchPapers, 1800000);
  }
  document.addEventListener('DOMContentLoaded', init);
})();
