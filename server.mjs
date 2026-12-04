import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync as readSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));

// Small .env reader keeps this preview dependency-free (Node 20+).
try {
  const envText = readSync(resolve(root, '.env'), 'utf8');
  for (const line of envText.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[1] in process.env) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
} catch { /* .env is optional */ }

const port = Number(process.env.PORT || 4173);
const entangleBase = (process.env.ENTANGLE_API_BASE || 'https://entangle-api.blueplant-079c08a7.spaincentral.azurecontainerapps.io/api/v1').replace(/\/+$/, '');
const triportKey = process.env.TRIPORT_API_KEY || '';
const alchemyKey = process.env.ALCHEMY_API_KEY || '';
const ankrRpcUrl = process.env.ANKR_RPC_URL || '';
const solidRpcKey = process.env.SOLIDRPC_API_KEY || '';
const configuredRpc = process.env.ELYSIUM_RPC_URL || (alchemyKey
  ? `https://elysium-mainnet.g.alchemy.com/v2/${alchemyKey}`
  : triportKey ? 'https://triport.io/rpc/elysium' : 'https://triport.io/public/elysium');
const primaryRpcName = process.env.ELYSIUM_RPC_URL
  ? 'Custom RPC'
  : alchemyKey ? 'Alchemy RPC'
    : triportKey ? 'Triport keyed RPC' : 'Triport public RPC';
const fallbackRpc = process.env.ELYSIUM_RPC_FALLBACK_URL || 'https://rpc.elysium.kinetiq.xyz';
const rpcProviders = [
  { name: primaryRpcName, url: configuredRpc, headers: triportKey && configuredRpc.includes('triport.io') ? { 'x-token': triportKey } : {} },
  ...(solidRpcKey ? [{ name: 'SolidRPC', url: `https://rpc.solidrpc.io/${solidRpcKey}/evm/99901`, headers: {} }] : []),
  ...(ankrRpcUrl ? [{ name: 'Ankr RPC', url: ankrRpcUrl, headers: {} }] : []),
  { name: 'Kinetiq public RPC fallback', url: fallbackRpc, headers: {} }
].filter(provider => provider.url);

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon'
};

const githubCache = new Map();
const cacheTtl = 5 * 60 * 1000;
function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
  res.end(JSON.stringify(data));
}

async function proxyEntangle(req, res, pathname, search) {
  const allowed = new Set(['health', 'stats', 'dashboard/stats', 'repositories', 'organizations', 'users', 'network/orgs', 'network/repos', 'network/contributors']);
  const endpoint = pathname.replace(/^\/proxy\/entangle\/?/, '').replace(/^\/+/, '');
  if (!allowed.has(endpoint)) { res.writeHead(404); res.end('Unknown Quantum data API route'); return; }
  const target = `${entangleBase}/${endpoint}${search || ''}`;
  const upstream = await fetch(target, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  const body = await upstream.arrayBuffer();
  res.writeHead(upstream.status, {
    'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Ares-Data-Source': 'Entangle-Core'
  });
  res.end(Buffer.from(body));
}

function githubSearchTarget(kind, url) {
  const perPage = Math.min(Math.max(Number(url.searchParams.get('per_page') || 8), 1), 20);
  const page = Math.min(Math.max(Number(url.searchParams.get('page') || 1), 1), 10);
  const queries = {
    repositories: { path: 'repositories', q: 'quantum computing in:name,description,readme', sort: 'stars' },
    organizations: { path: 'users', q: 'type:org quantum computing', sort: 'followers' },
    developers: { path: 'users', q: 'type:user quantum computing in:bio', sort: 'followers' }
  };
  const item = queries[kind];
  if (!item) return null;
  const target = new URL(`https://api.github.com/search/${item.path}`);
  target.searchParams.set('q', item.q);
  target.searchParams.set('sort', item.sort);
  target.searchParams.set('order', 'desc');
  target.searchParams.set('per_page', String(perPage));
  target.searchParams.set('page', String(page));
  return target;
}


const curatedGithubCache = { savedAt: 0, body: null };
// Curated index deliberately spans frameworks, simulators, QML, chemistry,
// benchmarking, error correction, and post-quantum security. This is a tracked
// sample of the ecosystem, not a claim to enumerate every quantum repository.
const curatedQuantumRepos = [
  'Qiskit/qiskit',
  'quantumlib/Cirq',
  'PennyLaneAI/pennylane',
  'qutip/qutip',
  'microsoft/qdk',
  'amazon-braket/amazon-braket-sdk-python',
  'NVIDIA/cuda-quantum',
  'unitaryfund/mitiq',
  'Qiskit/qiskit-aer',
  'quantumlib/qsim',
  'quantumlib/ReCirq',
  'qosf/awesome-quantum-software',
  'Qiskit/qiskit-machine-learning',
  'Qiskit/qiskit-nature',
  'GBisi/qsimbench',
  'QSBench/QSBench-Core-v1.0.0-demo',
  'quantumlib/Stim',
  'open-quantum-safe/liboqs'
];

async function githubApi(path) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'Ares-Quantum-Research-Dashboard', 'X-GitHub-Api-Version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(12000) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || `GitHub API HTTP ${response.status}`);
  return body;
}
async function proxyGithubCurated(res) {
  if (curatedGithubCache.body && Date.now() - curatedGithubCache.savedAt < 15 * 60 * 1000) {
    sendJson(res, 200, curatedGithubCache.body, { 'X-Ares-Data-Source': 'GitHub REST curated quantum index', 'X-Ares-Cache': 'HIT' });
    return;
  }
  const repoResults = await Promise.allSettled(curatedQuantumRepos.map(full => githubApi(`/repos/${full}`)));
  const repositories = repoResults.filter(x => x.status === 'fulfilled').map(x => x.value);
  if (!repositories.length) {
    const firstFailure = repoResults.find(item => item.status === 'rejected')?.reason;
    throw new Error(`GitHub curated quantum index failed${firstFailure ? `: ${firstFailure.message || firstFailure}` : ''}`);
  }
  const owners = [...new Set(repositories.map(repo => repo.owner?.login).filter(Boolean))];
  // Contributors are fetched from a small set of high-signal public projects. This
  // endpoint reports a sample, not a total count of all quantum developers.
  const contributorTargets = ['Qiskit/qiskit', 'PennyLaneAI/pennylane', 'quantumlib/Cirq'];
  const contributorResults = await Promise.allSettled(contributorTargets.map(full => githubApi(`/repos/${full}/contributors?per_page=5`)));
  const developersByLogin = new Map();
  contributorResults.forEach(result => {
    if (result.status === 'fulfilled' && Array.isArray(result.value)) {
      result.value.forEach(user => { if (user?.login) developersByLogin.set(user.login, user); });
    }
  });
  const pushedSince = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const body = {
    source: 'GITHUB REST · CURATED QUANTUM PROJECTS',
    total_count: repositories.length,
    tracked_project_count: repositories.length,
    repositories,
    organizations: owners.map(login => ({ login, name: login, html_url: `https://github.com/${login}`, description: 'Organization / owner of a tracked quantum software project.' })),
    developers: [...developersByLogin.values()].slice(0, 15),
    summary: {
      organizations: owners.length,
      contributor_sample: developersByLogin.size,
      stars_total: repositories.reduce((sum, repo) => sum + Number(repo.stargazers_count || 0), 0),
      forks_total: repositories.reduce((sum, repo) => sum + Number(repo.forks_count || 0), 0),
      pushed_last_30d: repositories.filter(repo => repo.pushed_at && new Date(repo.pushed_at).getTime() >= pushedSince).length,
      project_scope: 'curated_public_repositories',
      scope_note: 'A maintained tracked sample of open-source quantum projects; not a census of the whole ecosystem.'
    }
  };
  curatedGithubCache.savedAt = Date.now();
  curatedGithubCache.body = body;
  sendJson(res, 200, body, { 'X-Ares-Data-Source': 'GitHub REST curated quantum index', 'X-Ares-Cache': 'MISS' });
}

async function proxyGithub(req, res, url) {
  if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }); res.end('Method not allowed'); return; }
  const kind = url.pathname.split('/').filter(Boolean).at(-1);
  if (kind === 'curated') { await proxyGithubCurated(res); return; }
  const target = githubSearchTarget(kind, url);
  if (!target) { res.writeHead(404); res.end('Unknown GitHub search route'); return; }
  const key = target.toString();
  const cached = githubCache.get(key);
  if (cached && Date.now() - cached.savedAt < cacheTtl) {
    sendJson(res, 200, cached.body, { 'X-Ares-Data-Source': 'GitHub Search API', 'X-Ares-Cache': 'HIT' });
    return;
  }
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Ares-Quantum-Research-Dashboard',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const upstream = await fetch(target, { headers, signal: AbortSignal.timeout(15000) });
  const body = await upstream.json().catch(() => ({ message: 'GitHub returned an unreadable response' }));
  if (!upstream.ok) {
    sendJson(res, upstream.status, body, { 'X-Ares-Data-Source': 'GitHub Search API' });
    return;
  }
  githubCache.set(key, { body, savedAt: Date.now() });
  sendJson(res, 200, body, { 'X-Ares-Data-Source': 'GitHub Search API', 'X-Ares-Cache': 'MISS' });
}

const openAlexCache = { savedAt: 0, body: null };
async function proxyOpenAlex(res) {
  if (openAlexCache.body && Date.now() - openAlexCache.savedAt < 20 * 60 * 1000) {
    sendJson(res, 200, openAlexCache.body, { 'X-Ares-Data-Source': 'OpenAlex Works API', 'X-Ares-Cache': 'HIT' });
    return;
  }
  const searches = ['quantum computing', 'quantum error correction', 'quantum machine learning'];
  const fields = 'id,doi,display_name,publication_date,cited_by_count,type,authorships,primary_location,open_access';
  const responses = await Promise.allSettled(searches.map(async query => {
    const target = new URL('https://api.openalex.org/works');
    target.searchParams.set('search', query);
    target.searchParams.set('sort', 'publication_date:desc');
    target.searchParams.set('per-page', '18');
    target.searchParams.set('select', fields);
    if (process.env.OPENALEX_API_KEY) target.searchParams.set('api_key', process.env.OPENALEX_API_KEY);
    if (process.env.OPENALEX_MAILTO) target.searchParams.set('mailto', process.env.OPENALEX_MAILTO);
    const response = await fetch(target, {
      headers: { Accept: 'application/json', 'User-Agent': `AresQuantumDashboard/0.6 (${process.env.OPENALEX_MAILTO || 'public research dashboard'})` },
      signal: AbortSignal.timeout(18000)
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body?.message || `OpenAlex HTTP ${response.status}`);
    return { query, body };
  }));
  const successful = responses.filter(item => item.status === 'fulfilled').map(item => item.value);
  if (!successful.length) {
    const reason = responses.find(item => item.status === 'rejected')?.reason;
    throw new Error(`OpenAlex research feed unavailable${reason ? `: ${reason.message || reason}` : ''}`);
  }
  const merged = new Map();
  successful.forEach(({ query, body }) => {
    (body.results || []).forEach(work => {
      if (!work?.id) return;
      const current = merged.get(work.id);
      if (!current || (Number(work.cited_by_count) || 0) > (Number(current.cited_by_count) || 0)) {
        merged.set(work.id, { ...work, matched_queries: [...new Set([...(current?.matched_queries || []), query])] });
      } else current.matched_queries = [...new Set([...(current.matched_queries || []), query])];
    });
  });
  const works = [...merged.values()].sort((a, b) => String(b.publication_date || '').localeCompare(String(a.publication_date || ''))).slice(0, 45);
  const body = {
    source: 'OPENALEX WORKS API',
    fetched_at: new Date().toISOString(),
    query_count: successful.length,
    query_labels: successful.map(item => item.query),
    result_sample_count: works.length,
    total_matches_sampled: successful.reduce((sum, item) => sum + Number(item.body?.meta?.count || 0), 0),
    works,
    partial: successful.length < searches.length
  };
  openAlexCache.savedAt = Date.now();
  openAlexCache.body = body;
  sendJson(res, 200, body, { 'X-Ares-Data-Source': 'OpenAlex Works API', 'X-Ares-Cache': 'MISS' });
}

async function proxyElysium(req, res) {
  if (req.method !== 'POST') { res.writeHead(405, { Allow: 'POST' }); res.end('Method not allowed'); return; }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 65536) { res.writeHead(413); res.end('Payload too large'); return; }
  }
  let payload;
  try { payload = JSON.parse(raw || '{}'); } catch { res.writeHead(400); res.end('Invalid JSON'); return; }
  const allowedMethods = new Set(['eth_chainId', 'eth_blockNumber', 'net_version', 'eth_syncing', 'eth_getBlockByNumber']);
  if (!allowedMethods.has(payload.method)) { res.writeHead(403); res.end('RPC method is not enabled in this read-only preview'); return; }

  let lastError = null;
  for (const provider of rpcProviders) {
    try {
      const request = body => fetch(provider.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...provider.headers },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(12000)
      });
      // Verify every candidate provider before using it for any read call. This
      // prevents a stale or misconfigured fallback from supplying another chain's block.
      const chainProbe = await request({ jsonrpc: '2.0', id: 'ares-chain-check', method: 'eth_chainId', params: [] });
      const chainText = await chainProbe.text();
      if (!chainProbe.ok) throw new Error(`${provider.name} chain check returned HTTP ${chainProbe.status}`);
      let chainBody;
      try { chainBody = JSON.parse(chainText); } catch { throw new Error(`${provider.name} chain check returned invalid JSON`); }
      if (chainBody?.error || String(chainBody?.result || '').toLowerCase() !== '0x1863d') {
        throw new Error(`${provider.name} is not Elysium Mainnet (99901)`);
      }
      if (payload.method === 'eth_chainId') {
        sendJson(res, 200, { jsonrpc: '2.0', id: payload.id, result: '0x1863d' }, { 'X-Ares-Rpc-Provider': provider.name });
        return;
      }
      const upstream = await request(payload);
      const body = await upstream.text();
      if (!upstream.ok) throw new Error(`${provider.name} returned HTTP ${upstream.status}`);
      let parsed;
      try { parsed = JSON.parse(body); } catch { throw new Error(`${provider.name} returned invalid JSON`); }
      if (parsed?.error) throw new Error(`${provider.name}: ${parsed.error.message || 'JSON-RPC error'}`);
      sendJson(res, 200, parsed, { 'X-Ares-Rpc-Provider': provider.name });
      return;
    } catch (error) {
      lastError = error;
    }
  }
  sendJson(res, 502, { error: lastError?.message || 'All Elysium RPC providers failed' });
}

export async function handleRequest(req, res) {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    // Vercel rewrites public /proxy/* and /healthz paths into /api/* Functions.
    const pathname = url.pathname.replace(/^\/api(?=\/)/, '');
    if (pathname.startsWith('/proxy/entangle/')) {
      if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }); res.end('Method not allowed'); return; }
      await proxyEntangle(req, res, pathname, url.search);
      return;
    }
    if (pathname.startsWith('/proxy/github/')) { url.pathname = pathname; await proxyGithub(req, res, url); return; }
    if (pathname === '/proxy/research/papers') { if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }); res.end('Method not allowed'); return; } await proxyOpenAlex(res); return; }
    if (pathname === '/proxy/elysium') { await proxyElysium(req, res); return; }
    if (pathname === '/healthz') { sendJson(res, 200, { ok: true, app: 'Ares Quantum', chainId: 99901, rpc: 'read-only' }); return; }

    // Vercel serves static assets from its CDN. Keep the original local
    // preview behavior so `npm start` still serves index.html and assets.
    if (!process.env.VERCEL) {
      let staticPath = decodeURIComponent(url.pathname);
      if (staticPath.endsWith('/')) staticPath += 'index.html';
      const file = resolve(root, `.${staticPath}`);
      if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403); res.end('Forbidden'); return; }
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(body);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'ARES API route not found' }));
  } catch (error) {
    sendJson(res, 502, { error: String(error?.message || 'Proxy or file error') });
  }
}

// Local development keeps the original single-process server. On Vercel, the
// exported handler is invoked as a serverless Function and static files use the CDN.
if (!process.env.VERCEL) {
  createServer(handleRequest).listen(port, '0.0.0.0', () => {
    console.log(`Ares Quantum preview running at http://0.0.0.0:${port}`);
    console.log(`Entangle Core API: ${entangleBase}`);
    console.log(`Elysium Mainnet RPC: ${rpcProviders[0]?.url} (chain 99901, read-only)`);
    console.log('GitHub Search API fallback: enabled (add GITHUB_TOKEN to .env to increase API quota).');
    console.log('Press Ctrl+C to stop.');
  });
}

