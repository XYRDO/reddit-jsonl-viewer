/**
 * Arctic Photon Archive Studio
 * Separate menu module integrating Project Arctic Shift API & large-dump streaming workflows.
 * Attribution: Built around the open-source Project Arctic Shift API & schemas by ArthurHeitmann
 * (https://github.com/ArthurHeitmann/arctic_shift | https://arctic-shift.photon-reddit.com/).
 */

const ARCTIC_API_BASE = 'https://arctic-shift.photon-reddit.com';

const studioState = {
  activeSubTab: 'search', // 'search', 'tree', 'explorer', 'timeseries', 'streamer', 'credits'
  lastPayload: null,
  lastEndpoint: ''
};

window.renderArcticStudio = function renderArcticStudio() {
  const main = document.getElementById('appMain');
  if (!main) return;

  main.innerHTML = `
    <div class="studio-shell">
      <div class="studio-banner">
        <div>
          <h2 style="font-size:19px;margin-bottom:4px;">✨ Arctic Photon Archive Studio</h2>
          <p style="font-size:12.5px;color:var(--text-secondary);">
            Query archived Reddit posts, nested comment trees, user/subreddit stats, time series, or stream large <code>.jsonl</code> dumps.
            Powered by <a href="https://github.com/ArthurHeitmann/arctic_shift" target="_blank" rel="noopener">Project Arctic Shift</a> (by ArthurHeitmann).
          </p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="btn btn-sm" onclick="switchView('threaded')">← Back to Reader</button>
          <button class="btn btn-sm" onclick="openModal('disclaimerModal')">⚖️ Disclaimer</button>
        </div>
      </div>

      <div class="studio-nav">
        <button class="studio-tab ${studioState.activeSubTab === 'search' ? 'active' : ''}" onclick="setStudioTab('search')">🔍 Archive Search</button>
        <button class="studio-tab ${studioState.activeSubTab === 'tree' ? 'active' : ''}" onclick="setStudioTab('tree')">💬 Tree &amp; ID Lookup</button>
        <button class="studio-tab ${studioState.activeSubTab === 'explorer' ? 'active' : ''}" onclick="setStudioTab('explorer')">👤 Subreddits &amp; Users</button>
        <button class="studio-tab ${studioState.activeSubTab === 'timeseries' ? 'active' : ''}" onclick="setStudioTab('timeseries')">📈 Time Series &amp; Aggregates</button>
        <button class="studio-tab ${studioState.activeSubTab === 'streamer' ? 'active' : ''}" onclick="setStudioTab('streamer')">🗜️ Large Dump Streamer</button>
        <button class="studio-tab ${studioState.activeSubTab === 'credits' ? 'active' : ''}" onclick="setStudioTab('credits')">⚖️ Credits &amp; Legal</button>
      </div>

      <div id="studioTabBody"></div>
    </div>
  `;

  renderStudioTabBody();
};

function setStudioTab(tab) {
  studioState.activeSubTab = tab;
  window.renderArcticStudio();
}

function renderStudioTabBody() {
  const body = document.getElementById('studioTabBody');
  if (!body) return;

  switch (studioState.activeSubTab) {
    case 'tree':
      renderStudioTreeTab(body);
      break;
    case 'explorer':
      renderStudioExplorerTab(body);
      break;
    case 'timeseries':
      renderStudioTimeSeriesTab(body);
      break;
    case 'streamer':
      renderStudioStreamerTab(body);
      break;
    case 'credits':
      renderStudioCreditsTab(body);
      break;
    case 'search':
    default:
      renderStudioSearchTab(body);
      break;
  }
}

// 1. Archive Search Tab
function renderStudioSearchTab(container) {
  container.innerHTML = `
    <div class="studio-card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <h3 style="font-size:15px;">🔍 Posts &amp; Comments Archive Search</h3>
        <span style="font-size:11.5px;color:var(--text-muted);">Endpoints: /api/posts/search &amp; /api/comments/search</span>
      </div>

      <div class="studio-form-grid">
        <div class="filter-group">
          <label class="filter-label">Record Type</label>
          <select class="input-control" id="asSearchType" onchange="updateStudioSearchUrl()">
            <option value="posts">Posts (/api/posts/search)</option>
            <option value="comments">Comments (/api/comments/search)</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="filter-label">Subreddit</label>
          <input type="text" class="input-control" id="asSubreddit" placeholder="e.g. worldnews" oninput="updateStudioSearchUrl()">
        </div>
        <div class="filter-group">
          <label class="filter-label">Author</label>
          <input type="text" class="input-control" id="asAuthor" placeholder="e.g. spez" oninput="updateStudioSearchUrl()">
        </div>
        <div class="filter-group">
          <label class="filter-label">Keyword (Title / Query / Body)</label>
          <input type="text" class="input-control" id="asQuery" placeholder="Use with subreddit/author" oninput="updateStudioSearchUrl()">
        </div>
        <div class="filter-group">
          <label class="filter-label">After Date (ISO / Epoch / e.g. 7d)</label>
          <input type="text" class="input-control" id="asAfter" placeholder="e.g. 2024-01-01 or 30d" oninput="updateStudioSearchUrl()">
        </div>
        <div class="filter-group">
          <label class="filter-label">Before Date</label>
          <input type="text" class="input-control" id="asBefore" placeholder="e.g. 2025-01-01" oninput="updateStudioSearchUrl()">
        </div>
        <div class="filter-group">
          <label class="filter-label">Limit (1–100 or auto)</label>
          <input type="text" class="input-control" id="asLimit" value="25" oninput="updateStudioSearchUrl()">
        </div>
        <div class="filter-group">
          <label class="filter-label">Sort (created_utc)</label>
          <select class="input-control" id="asSort" onchange="updateStudioSearchUrl()">
            <option value="desc">Newest First (desc)</option>
            <option value="asc">Oldest First (asc)</option>
          </select>
        </div>
      </div>

      <div class="studio-form-grid" id="asExtraRow">
        <div class="filter-group">
          <label class="filter-label">Link ID (Comments only)</label>
          <input type="text" class="input-control" id="asLinkId" placeholder="e.g. z1c9z or t3_z1c9z" oninput="updateStudioSearchUrl()">
        </div>
        <div class="filter-group">
          <label class="filter-label">Flair Text</label>
          <input type="text" class="input-control" id="asFlair" placeholder="Post link_flair_text" oninput="updateStudioSearchUrl()">
        </div>
        <div class="filter-group">
          <label class="filter-label">NSFW Filter (Posts)</label>
          <select class="input-control" id="asNsfw" onchange="updateStudioSearchUrl()">
            <option value="">Any</option>
            <option value="false">SFW Only (over_18=false)</option>
            <option value="true">NSFW Only (over_18=true)</option>
          </select>
        </div>
      </div>

      <div class="studio-url-preview" id="asSearchUrlPreview"></div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="runStudioSearch(true)">Fetch &amp; Open in Reader</button>
        <button class="btn" onclick="runStudioSearch(false)">Preview Below</button>
        <button class="btn" onclick="openCurrentStudioUrl()">↗ Open API URL in Tab</button>
      </div>

      <div class="studio-status-box" id="asSearchStatus"></div>
      <div id="asSearchResults"></div>
    </div>
  `;
  updateStudioSearchUrl();
}

function buildStudioSearchPath() {
  const type = document.getElementById('asSearchType')?.value || 'posts';
  const endpoint = type === 'comments' ? '/api/comments/search' : '/api/posts/search';
  const params = new URLSearchParams();

  const sub = document.getElementById('asSubreddit')?.value.trim().replace(/^r\//i, '');
  const auth = document.getElementById('asAuthor')?.value.trim().replace(/^u\//i, '');
  const q = document.getElementById('asQuery')?.value.trim();
  const after = document.getElementById('asAfter')?.value.trim();
  const before = document.getElementById('asBefore')?.value.trim();
  const limit = document.getElementById('asLimit')?.value.trim() || '25';
  const sort = document.getElementById('asSort')?.value || 'desc';
  const linkId = document.getElementById('asLinkId')?.value.trim();
  const flair = document.getElementById('asFlair')?.value.trim();
  const nsfw = document.getElementById('asNsfw')?.value;

  if (sub) params.set('subreddit', sub);
  if (auth) params.set('author', auth);
  if (q) params.set(type === 'comments' ? 'body' : 'query', q);
  if (after) params.set('after', after);
  if (before) params.set('before', before);
  if (limit) params.set('limit', limit);
  if (sort) params.set('sort', sort);
  if (type === 'comments' && linkId) params.set('link_id', linkId);
  if (type === 'posts' && flair) params.set('link_flair_text', flair);
  if (type === 'posts' && nsfw) params.set('over_18', nsfw);

  return `${endpoint}?${params.toString()}`;
}

function updateStudioSearchUrl() {
  const path = buildStudioSearchPath();
  studioState.lastEndpoint = path;
  const elPreview = document.getElementById('asSearchUrlPreview');
  if (elPreview) elPreview.textContent = `${ARCTIC_API_BASE}${path}`;
}

function openCurrentStudioUrl() {
  if (studioState.lastEndpoint) {
    window.open(`${ARCTIC_API_BASE}${studioState.lastEndpoint}`, '_blank', 'noopener');
  }
}

async function runStudioSearch(openInReader) {
  const path = buildStudioSearchPath();
  const statusEl = document.getElementById('asSearchStatus');
  const resultsEl = document.getElementById('asSearchResults');

  const payload = await executeArcticApiCall(path, statusEl);
  if (!payload) return;

  const items = Array.isArray(payload.data) ? payload.data : [];
  if (items.length === 0) {
    setStatusBox(statusEl, 'Query succeeded, but 0 matching records were returned.', 'warn');
    if (resultsEl) resultsEl.innerHTML = '';
    return;
  }

  const posts = [];
  const comments = [];
  extractFromAnyJson(payload, posts, comments);

  if (openInReader) {
    mergeDataset(posts, comments);
    switchView('threaded');
    showToast(`Loaded ${posts.length} posts & ${comments.length} comments from Archive Studio!`);
    return;
  }

  setStatusBox(statusEl, `Returned ${items.length} records (${posts.length} posts, ${comments.length} comments).`, 'ok');
  if (resultsEl) {
    resultsEl.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:10px;">
        <button class="btn btn-primary btn-sm" onclick="loadLastStudioIntoReader()">Load These Into Reader</button>
        <button class="btn btn-sm" onclick="downloadStudioJson()">Export Raw JSON</button>
      </div>
      ${renderGenericRecordsTable(items)}
    `;
  }
}

// 2. Comment Tree & ID Lookup Tab
function renderStudioTreeTab(container) {
  container.innerHTML = `
    <div class="studio-card">
      <h3 style="font-size:15px;">💬 Comment Tree Reconstruction (/api/comments/tree)</h3>
      <p style="font-size:12.5px;color:var(--text-secondary);">
        Fetch a post and its full nested comment tree directly into the Threaded Reader.
      </p>
      <div class="studio-form-grid">
        <div class="filter-group">
          <label class="filter-label">Post Link ID (Required)</label>
          <input type="text" class="input-control" id="asTreeLinkId" placeholder="e.g. 7cff0b or t3_7cff0b">
        </div>
        <div class="filter-group">
          <label class="filter-label">Parent Comment ID (Optional)</label>
          <input type="text" class="input-control" id="asTreeParentId" placeholder="e.g. t1_dppum98">
        </div>
        <div class="filter-group">
          <label class="filter-label">Limit (1–25000)</label>
          <input type="number" class="input-control" id="asTreeLimit" value="200" min="1" max="25000">
        </div>
        <div class="filter-group">
          <label class="filter-label">Start Depth / Breadth</label>
          <input type="number" class="input-control" id="asTreeDepth" value="6" min="1" max="20">
        </div>
      </div>
      <div>
        <button class="btn btn-primary" onclick="fetchStudioCommentTree()">Fetch Post + Tree &amp; Open Reader</button>
      </div>
      <div class="studio-status-box" id="asTreeStatus"></div>
    </div>

    <div class="studio-card">
      <h3 style="font-size:15px;">🆔 Batch ID Lookup &amp; Short Link Resolver</h3>
      <div class="studio-form-grid">
        <div class="filter-group">
          <label class="filter-label">Lookup Type</label>
          <select class="input-control" id="asLookupType">
            <option value="posts">Post IDs (/api/posts/ids)</option>
            <option value="comments">Comment IDs (/api/comments/ids)</option>
            <option value="subreddits">Subreddit IDs (/api/subreddits/ids)</option>
            <option value="short_links">Short Links (/api/short_links)</option>
          </select>
        </div>
        <div class="filter-group" style="grid-column: span 2;">
          <label class="filter-label">Comma-Separated IDs or Short Paths (max 500)</label>
          <input type="text" class="input-control" id="asLookupIds" placeholder="e.g. ei30r4,eitwb3  or  /r/running/s/3TzXiyxaMD">
        </div>
      </div>
      <div>
        <button class="btn btn-primary" onclick="runStudioIdLookup(true)">Lookup &amp; Load</button>
        <button class="btn" onclick="runStudioIdLookup(false)">Preview JSON Table</button>
      </div>
      <div class="studio-status-box" id="asLookupStatus"></div>
      <div id="asLookupResults"></div>
    </div>
  `;
}

async function fetchStudioCommentTree() {
  const linkId = document.getElementById('asTreeLinkId')?.value.trim();
  const parentId = document.getElementById('asTreeParentId')?.value.trim();
  const limit = document.getElementById('asTreeLimit')?.value.trim() || '200';
  const depth = document.getElementById('asTreeDepth')?.value.trim() || '6';
  const statusEl = document.getElementById('asTreeStatus');

  if (!linkId) {
    setStatusBox(statusEl, 'Please provide a Post Link ID (e.g. 7cff0b).', 'warn');
    return;
  }

  const cleanPostId = linkId.replace(/^t3_/i, '');
  const treeParams = new URLSearchParams({ link_id: cleanPostId, limit, start_depth: depth, start_breadth: depth });
  if (parentId) treeParams.set('parent_id', parentId);

  // Fetch post metadata + comment tree sequentially to be gentle on rate limits
  const postPayload = await executeArcticApiCall(`/api/posts/ids?ids=${encodeURIComponent(cleanPostId)}`, statusEl);
  const treePayload = await executeArcticApiCall(`/api/comments/tree?${treeParams.toString()}`, statusEl);
  if (!treePayload && !postPayload) return;

  const posts = [];
  const comments = [];
  if (postPayload) extractFromAnyJson(postPayload, posts, comments);
  if (treePayload) extractFromAnyJson(treePayload, posts, comments);

  if (posts.length === 0 && comments.length === 0) {
    setStatusBox(statusEl, 'No post or comments found for that ID.', 'warn');
    return;
  }

  mergeDataset(posts, comments);
  switchView('threaded');
  showToast(`Loaded thread (${posts.length} post, ${comments.length} comments)`);
}

async function runStudioIdLookup(loadReader) {
  const type = document.getElementById('asLookupType')?.value;
  const raw = document.getElementById('asLookupIds')?.value.trim();
  const statusEl = document.getElementById('asLookupStatus');
  const resultsEl = document.getElementById('asLookupResults');

  if (!raw) {
    setStatusBox(statusEl, 'Enter one or more comma-separated IDs or paths.', 'warn');
    return;
  }

  let path = '';
  if (type === 'short_links') {
    path = `/api/short_links?paths=${encodeURIComponent(raw)}`;
  } else {
    path = `/api/${type}/ids?ids=${encodeURIComponent(raw)}`;
  }

  const payload = await executeArcticApiCall(path, statusEl);
  if (!payload) return;

  const items = Array.isArray(payload.data) ? payload.data : [];
  if (loadReader && (type === 'posts' || type === 'comments')) {
    const posts = [];
    const comments = [];
    extractFromAnyJson(payload, posts, comments);
    if (posts.length || comments.length) {
      mergeDataset(posts, comments);
      switchView('threaded');
      showToast(`Loaded ${posts.length} posts & ${comments.length} comments`);
      return;
    }
  }

  setStatusBox(statusEl, `Retrieved ${items.length} item(s).`, 'ok');
  if (resultsEl) {
    resultsEl.innerHTML = `<pre class="json-viewer-pre" style="max-height:360px;">${escapeHtml(JSON.stringify(payload, null, 2))}</pre>`;
  }
}

// 3. Subreddits & Users Explorer Tab
function renderStudioExplorerTab(container) {
  container.innerHTML = `
    <div class="studio-card">
      <h3 style="font-size:15px;">👤 Subreddits, Rules, Wikis &amp; User Interactions</h3>
      <div class="studio-form-grid">
        <div class="filter-group">
          <label class="filter-label">Explorer Endpoint</label>
          <select class="input-control" id="asExpMode">
            <option value="sub_search">Subreddit Search (/api/subreddits/search)</option>
            <option value="sub_rules">Subreddit Rules (/api/subreddits/rules)</option>
            <option value="sub_wikis">Subreddit Wiki List (/api/subreddits/wikis/list)</option>
            <option value="user_search">User Search (/api/users/search)</option>
            <option value="user_users">User-to-User Interactions</option>
            <option value="user_subs">User-to-Subreddit Interactions</option>
            <option value="user_flairs">User Aggregate Flairs</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="filter-label">Subreddit / Prefix</label>
          <input type="text" class="input-control" id="asExpSub" placeholder="e.g. ask or askreddit,politics">
        </div>
        <div class="filter-group">
          <label class="filter-label">Author / Prefix</label>
          <input type="text" class="input-control" id="asExpAuthor" placeholder="e.g. spez">
        </div>
        <div class="filter-group">
          <label class="filter-label">Limit</label>
          <input type="number" class="input-control" id="asExpLimit" value="25" min="1" max="100">
        </div>
      </div>

      <div>
        <button class="btn btn-primary" onclick="runStudioExplorer()">Run Explorer Query</button>
      </div>
      <div class="studio-status-box" id="asExpStatus"></div>
      <div id="asExpResults"></div>
    </div>
  `;
}

async function runStudioExplorer() {
  const mode = document.getElementById('asExpMode')?.value;
  const sub = document.getElementById('asExpSub')?.value.trim().replace(/^r\//i, '');
  const auth = document.getElementById('asExpAuthor')?.value.trim().replace(/^u\//i, '');
  const limit = document.getElementById('asExpLimit')?.value.trim() || '25';
  const statusEl = document.getElementById('asExpStatus');
  const resultsEl = document.getElementById('asExpResults');

  const p = new URLSearchParams();
  let endpoint = '';

  if (mode === 'sub_search') {
    endpoint = '/api/subreddits/search';
    if (sub) p.set(sub.includes(',') ? 'subreddit' : 'subreddit_prefix', sub);
    p.set('limit', limit);
  } else if (mode === 'sub_rules') {
    endpoint = '/api/subreddits/rules';
    if (!sub) return setStatusBox(statusEl, 'Enter one or more comma-separated subreddits.', 'warn');
    p.set('subreddits', sub);
  } else if (mode === 'sub_wikis') {
    endpoint = '/api/subreddits/wikis/list';
    if (!sub) return setStatusBox(statusEl, 'Enter a subreddit name.', 'warn');
    p.set('subreddit', sub);
  } else if (mode === 'user_search') {
    endpoint = '/api/users/search';
    if (auth) p.set('author_prefix', auth);
    p.set('limit', limit);
  } else if (mode === 'user_users') {
    endpoint = '/api/users/interactions/users';
    if (!auth) return setStatusBox(statusEl, 'Author is required for interaction lookup.', 'warn');
    p.set('author', auth);
    if (sub) p.set('subreddit', sub);
    p.set('limit', limit);
  } else if (mode === 'user_subs') {
    endpoint = '/api/users/interactions/subreddits';
    if (!auth) return setStatusBox(statusEl, 'Author is required for interaction lookup.', 'warn');
    p.set('author', auth);
    p.set('limit', limit);
  } else if (mode === 'user_flairs') {
    endpoint = '/api/users/aggregate_flairs';
    if (!auth) return setStatusBox(statusEl, 'Author is required.', 'warn');
    p.set('author', auth);
  }

  const payload = await executeArcticApiCall(`${endpoint}?${p.toString()}`, statusEl);
  if (!payload) return;

  const data = payload.data;
  setStatusBox(statusEl, 'Explorer query completed.', 'ok');
  if (resultsEl) {
    if (Array.isArray(data)) {
      resultsEl.innerHTML = renderGenericRecordsTable(data) +
        `<details style="margin-top:10px;"><summary style="cursor:pointer;font-size:12px;">View Raw JSON</summary><pre class="json-viewer-pre">${escapeHtml(JSON.stringify(payload, null, 2))}</pre></details>`;
    } else {
      resultsEl.innerHTML = `<pre class="json-viewer-pre">${escapeHtml(JSON.stringify(payload, null, 2))}</pre>`;
    }
  }
}

// 4. Time Series & Aggregations Tab
function renderStudioTimeSeriesTab(container) {
  container.innerHTML = `
    <div class="studio-card">
      <h3 style="font-size:15px;">📈 Time Series &amp; Search Aggregations</h3>
      <div class="studio-form-grid">
        <div class="filter-group">
          <label class="filter-label">Mode</label>
          <select class="input-control" id="asTsMode">
            <option value="time_series">Time Series (/api/time_series)</option>
            <option value="agg_posts">Posts Aggregate (/api/posts/search/aggregate)</option>
            <option value="agg_comments">Comments Aggregate (/api/comments/search/aggregate)</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="filter-label">Time Series Key (if Time Series)</label>
          <input type="text" class="input-control" id="asTsKey" value="global/posts/count" placeholder="e.g. r/askreddit/subscribers">
        </div>
        <div class="filter-group">
          <label class="filter-label">Precision / Frequency</label>
          <select class="input-control" id="asTsPrecision">
            <option value="year">year</option>
            <option value="quarter">quarter</option>
            <option value="month" selected>month</option>
            <option value="week">week</option>
            <option value="day">day</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="filter-label">Group By (if Aggregate)</label>
          <select class="input-control" id="asTsAggField">
            <option value="created_utc">created_utc</option>
            <option value="author">author</option>
            <option value="subreddit">subreddit</option>
          </select>
        </div>
        <div class="filter-group">
          <label class="filter-label">Subreddit (Aggregate filter)</label>
          <input type="text" class="input-control" id="asTsSub" placeholder="e.g. announcements">
        </div>
        <div class="filter-group">
          <label class="filter-label">Author (Aggregate filter)</label>
          <input type="text" class="input-control" id="asTsAuth" placeholder="optional">
        </div>
      </div>
      <div>
        <button class="btn btn-primary" onclick="runStudioTimeSeries()">Run Chart Query</button>
      </div>
      <div class="studio-status-box" id="asTsStatus"></div>
      <div id="asTsResults"></div>
    </div>
  `;
}

async function runStudioTimeSeries() {
  const mode = document.getElementById('asTsMode')?.value;
  const key = document.getElementById('asTsKey')?.value.trim();
  const prec = document.getElementById('asTsPrecision')?.value;
  const agg = document.getElementById('asTsAggField')?.value;
  const sub = document.getElementById('asTsSub')?.value.trim().replace(/^r\//i, '');
  const auth = document.getElementById('asTsAuth')?.value.trim().replace(/^u\//i, '');
  const statusEl = document.getElementById('asTsStatus');
  const resultsEl = document.getElementById('asTsResults');

  const p = new URLSearchParams();
  let endpoint = '';
  if (mode === 'time_series') {
    endpoint = '/api/time_series';
    p.set('key', key || 'global/posts/count');
    p.set('precision', prec);
  } else {
    endpoint = mode === 'agg_posts' ? '/api/posts/search/aggregate' : '/api/comments/search/aggregate';
    p.set('aggregate', agg);
    if (agg === 'created_utc') p.set('frequency', prec);
    if (sub) p.set('subreddit', sub);
    if (auth) p.set('author', auth);
    p.set('limit', '50');
  }

  const payload = await executeArcticApiCall(`${endpoint}?${p.toString()}`, statusEl);
  if (!payload) return;

  const rows = Array.isArray(payload.data) ? payload.data : [];
  setStatusBox(statusEl, `Received ${rows.length} aggregation bucket(s).`, 'ok');

  if (rows.length > 0 && resultsEl) {
    const valKey = Object.keys(rows[0]).find(k => typeof rows[0][k] === 'number' && k !== 'created_utc') || 'count';
    const labelKey = Object.keys(rows[0]).find(k => k !== valKey) || 'key';
    const maxVal = Math.max(1, ...rows.map(r => Number(r[valKey] || 0)));

    const bars = rows.slice(0, 40).map(r => {
      let lbl = r[labelKey];
      if (labelKey === 'created_utc' && typeof lbl === 'number') {
        lbl = new Date(lbl * 1000).toISOString().slice(0, 10);
      }
      const val = Number(r[valKey] || 0);
      const pct = Math.round((val / maxVal) * 100);
      return `
        <div class="bar-row">
          <div class="bar-label" style="width:160px;">${escapeHtml(String(lbl))}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <div class="bar-val" style="width:85px;">${val.toLocaleString()}</div>
        </div>
      `;
    }).join('');

    resultsEl.innerHTML = `<div style="margin-top:8px;">${bars}</div>`;
  }
}

// 5. Large Dump Streamer Tab
function renderStudioStreamerTab(container) {
  container.innerHTML = `
    <div class="studio-card">
      <h3 style="font-size:15px;">🗜️ Large JSONL / NDJSON Streamer (Filter-on-Import)</h3>
      <p style="font-size:12.5px;color:var(--text-secondary);line-height:1.5;">
        Stream massive <code>.jsonl</code> or <code>.ndjson</code> dumps line-by-line without loading the entire text into browser memory at once. Set optional pre-import filters below to extract only matching records.
      </p>

      <div class="studio-form-grid">
        <div class="filter-group">
          <label class="filter-label">Only Subreddit (optional)</label>
          <input type="text" class="input-control" id="streamFilterSub" placeholder="e.g. science">
        </div>
        <div class="filter-group">
          <label class="filter-label">Only Author (optional)</label>
          <input type="text" class="input-control" id="streamFilterAuth" placeholder="e.g. username">
        </div>
        <div class="filter-group">
          <label class="filter-label">Contains Keyword (optional)</label>
          <input type="text" class="input-control" id="streamFilterKw" placeholder="case-insensitive text">
        </div>
        <div class="filter-group">
          <label class="filter-label">Max Matched Records</label>
          <input type="number" class="input-control" id="streamMaxRecords" value="5000" min="10" max="100000">
        </div>
      </div>

      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
        <input type="file" id="streamFileInput" accept=".jsonl,.ndjson,.json,.txt" style="display:none;">
        <button class="btn btn-primary" onclick="document.getElementById('streamFileInput').click()">📂 Select Large .jsonl / .ndjson File</button>
        <label class="checkbox-row">
          <input type="checkbox" id="streamReplaceCheck" checked>
          <span>Replace current dataset</span>
        </label>
      </div>

      <div class="progress-track"><div class="progress-fill" id="streamProgressFill"></div></div>
      <div class="studio-status-box" id="streamStatusBox"></div>
    </div>

    <div class="studio-card">
      <h4 style="font-size:14px;">📦 Working with Compressed <code>.zst</code> Dumps</h4>
      <p style="font-size:12.5px;color:var(--text-secondary);line-height:1.5;">
        Monthly dumps from <a href="https://github.com/ArthurHeitmann/arctic_shift/blob/master/download_links.md" target="_blank" rel="noopener">Arctic Shift Releases</a> are Zstandard-compressed (<code>.zst</code>) and can be many gigabytes. Use ArthurHeitmann's recommended streaming workflow (<code>pip install zstandard</code>) or extract a filtered <code>.jsonl</code> slice locally before opening it here:
      </p>
      <pre class="json-viewer-pre" style="max-height:180px;"># Quick CLI filter with zstdcat / python before opening in viewer:
python -c "import zstandard, json; d=zstandard.ZstdDecompressor();
with open('RS_2024-01.zst','rb') as f, open('filtered.jsonl','w',encoding='utf-8') as out:
  for line in d.stream_reader(f): pass"
# Or use official scripts/processFiles.py from ArthurHeitmann/arctic_shift</pre>
    </div>
  `;

  const inp = document.getElementById('streamFileInput');
  if (inp) {
    inp.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        streamLargeJsonlFile(e.target.files[0]);
      }
      e.target.value = '';
    });
  }
}

async function streamLargeJsonlFile(file) {
  const subFilter = (document.getElementById('streamFilterSub')?.value || '').trim().toLowerCase().replace(/^r\//, '');
  const authFilter = (document.getElementById('streamFilterAuth')?.value || '').trim().toLowerCase().replace(/^u\//, '');
  const kwFilter = (document.getElementById('streamFilterKw')?.value || '').trim().toLowerCase();
  const maxRecords = parseInt(document.getElementById('streamMaxRecords')?.value || '5000', 10);
  const replace = document.getElementById('streamReplaceCheck')?.checked;
  const fillEl = document.getElementById('streamProgressFill');
  const statusEl = document.getElementById('streamStatusBox');

  if (!file.stream || typeof TextDecoderStream === 'undefined') {
    setStatusBox(statusEl, 'Streaming API unavailable in this browser; falling back to standard loader.', 'warn');
    processFiles([file]);
    return;
  }

  const totalBytes = file.size || 1;
  let bytesRead = 0;
  let lineCount = 0;
  const posts = [];
  const comments = [];

  setStatusBox(statusEl, `Streaming ${file.name} (${(totalBytes / 1048576).toFixed(2)} MB)...`, 'ok');

  const byteCountingStream = new TransformStream({
    transform(chunk, controller) {
      bytesRead += chunk.byteLength;
      controller.enqueue(chunk);
    }
  });

  const reader = file.stream()
    .pipeThrough(byteCountingStream)
    .pipeThrough(new TextDecoderStream())
    .getReader();

  let leftover = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      const text = leftover + value;
      const lines = text.split('\n');
      leftover = lines.pop() || '';

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        lineCount++;
        try {
          const obj = JSON.parse(line);
          if (matchesStreamFilter(obj, subFilter, authFilter, kwFilter)) {
            classifyAndAdd(obj, posts, comments);
            if (posts.length + comments.length >= maxRecords) {
              await reader.cancel();
              break;
            }
          }
        } catch (e) {}
      }

      if (fillEl) fillEl.style.width = `${Math.min(100, Math.round((bytesRead / totalBytes) * 100))}%`;
      if (posts.length + comments.length >= maxRecords) break;
    }

    if (leftover.trim() && posts.length + comments.length < maxRecords) {
      try {
        const obj = JSON.parse(leftover.trim());
        if (matchesStreamFilter(obj, subFilter, authFilter, kwFilter)) {
          classifyAndAdd(obj, posts, comments);
        }
      } catch (e) {}
    }

    if (fillEl) fillEl.style.width = '100%';
    if (replace) {
      loadDataset(posts, comments);
    } else {
      mergeDataset(posts, comments);
    }

    setStatusBox(statusEl, `Done! Scanned ${lineCount.toLocaleString()} lines and loaded ${posts.length} posts & ${comments.length} comments.`, 'ok');
    showToast(`Streamed ${posts.length + comments.length} matching records!`);
  } catch (err) {
    setStatusBox(statusEl, `Streaming error: ${err.message}`, 'err');
  }
}

function matchesStreamFilter(obj, subFilter, authFilter, kwFilter) {
  if (!obj || typeof obj !== 'object') return false;
  if (subFilter && (obj.subreddit || '').toLowerCase() !== subFilter) return false;
  if (authFilter && (obj.author || '').toLowerCase() !== authFilter) return false;
  if (kwFilter) {
    const hay = `${obj.title || ''} ${obj.selftext || ''} ${obj.body || ''}`.toLowerCase();
    if (!hay.includes(kwFilter)) return false;
  }
  return true;
}

// 6. Credits, Attribution & Legal Tab
function renderStudioCreditsTab(container) {
  container.innerHTML = `
    <div class="studio-card">
      <div class="legal-notice-box">
        <div>
          <h4>🙏 Credits &amp; Attribution</h4>
          <p>
            The Archive Studio API explorer, retrieval metadata tags (<code>_meta</code>, <code>2023-04+</code> / <code>2023-11+</code> / <code>2026-10</code> schema formats), and dump-streaming design are built around the open-source <strong>Project Arctic Shift</strong> repository and community API created by <a href="https://github.com/ArthurHeitmann" target="_blank" rel="noopener">ArthurHeitmann</a>:
          </p>
          <ul>
            <li>Repository: <a href="https://github.com/ArthurHeitmann/arctic_shift" target="_blank" rel="noopener">github.com/ArthurHeitmann/arctic_shift</a></li>
            <li>Web &amp; API Host: <a href="https://arctic-shift.photon-reddit.com/" target="_blank" rel="noopener">arctic-shift.photon-reddit.com</a> (Status: <a href="https://status.arctic-shift.photon-reddit.com" target="_blank" rel="noopener">status page</a>)</li>
          </ul>
        </div>

        <div>
          <h4>⚖️ Intended Use, Rate Limits &amp; Legal Compliance</h4>
          <ul>
            <li><strong>Research &amp; Archival Reading Only:</strong> Intended strictly for reading user-owned exports, moderation review, and legitimate research.</li>
            <li><strong>Criminal &amp; Unlawful Offence Prohibition:</strong> Must <strong>not</strong> be used for harassment, stalking, doxxing, unauthorized scraping, fraud, defamation, or violating applicable privacy/data-protection laws or platform Terms of Service.</li>
            <li><strong>Community Service Etiquette:</strong> Arctic Shift is a free, rate-limited API with no uptime or performance guarantees. Do not flood the API; respect HTTP <code>429</code> reset headers and use offline compressed dumps for bulk research.</li>
          </ul>
        </div>

        <div>
          <h4>🗑️ Data Removal Resources</h4>
          <p>If you wish to check whether your content appears in public archives or request removal:</p>
          <ul>
            <li><a href="https://docs.google.com/forms/d/e/1FAIpQLSfzkmE8Bg6K_xii7aRm66ljzvo2tR59lTsdJ99acW4WX786Vw/viewform?usp=sf_link" target="_blank" rel="noopener">Arctic Shift Removal &amp; Support Form</a></li>
            <li><a href="https://docs.google.com/forms/d/1JSYY0HbudmYYjnZaAMgf2y_GDFgHzZTolK6Yqaz6_kQ" target="_blank" rel="noopener">Pushshift Removal Form</a> • <a href="https://removals.pullpush.io/" target="_blank" rel="noopener">PullPush Removals</a></li>
          </ul>
        </div>
      </div>
    </div>
  `;
}

// Shared API Helper (with localhost proxy fallback for desktop app / node server)
async function executeArcticApiCall(apiPath, statusEl) {
  const fullUrl = `${ARCTIC_API_BASE}${apiPath}`;
  studioState.lastEndpoint = apiPath;
  setStatusBox(statusEl, `⏳ Querying ${apiPath}...`, 'ok');

  let resp;
  try {
    resp = await fetch(fullUrl, { headers: { 'Accept': 'application/json' } });
  } catch (directErr) {
    // Try local proxy when served via server.js or desktop .exe
    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocalHost) {
      try {
        resp = await fetch(`/api/arctic-proxy?path=${encodeURIComponent(apiPath)}`);
      } catch (proxyErr) {
        setStatusBox(statusEl, `Network error: ${proxyErr.message}`, 'err');
        return null;
      }
    } else {
      setStatusBox(
        statusEl,
        `Browser fetch blocked or offline (${directErr.message}). You can open <a href="${escapeHtml(fullUrl)}" target="_blank" rel="noopener">the API URL directly</a> in a new tab, copy the JSON, and use "📋 Paste" — or run the standalone Windows app.`,
        'err'
      );
      return null;
    }
  }

  let data = null;
  try {
    data = await resp.json();
  } catch (e) {
    setStatusBox(statusEl, `HTTP ${resp.status}: Non-JSON response received.`, 'err');
    return null;
  }

  if (resp.status === 429) {
    const reset = resp.headers.get('X-RateLimit-Reset') || 'a few';
    setStatusBox(statusEl, `Rate limit reached (HTTP 429). Wait ${escapeHtml(reset)} seconds before retrying.`, 'warn');
    return null;
  }

  if (!resp.ok || data?.error) {
    setStatusBox(statusEl, `API returned notice: ${escapeHtml(data?.error || ('HTTP ' + resp.status))}. Tip: narrow your subreddit/author/date range or reduce limit.`, 'warn');
    return null;
  }

  studioState.lastPayload = data;
  return data;
}

function setStatusBox(elBox, htmlMsg, level) {
  if (!elBox) return;
  elBox.className = 'studio-status-box visible';
  if (level === 'err') elBox.style.borderColor = 'var(--danger)';
  else if (level === 'warn') elBox.style.borderColor = 'var(--warning)';
  else elBox.style.borderColor = 'var(--accent)';
  elBox.innerHTML = htmlMsg;
}

function loadLastStudioIntoReader() {
  if (!studioState.lastPayload) return;
  const posts = [];
  const comments = [];
  extractFromAnyJson(studioState.lastPayload, posts, comments);
  mergeDataset(posts, comments);
  switchView('threaded');
  showToast(`Loaded ${posts.length} posts & ${comments.length} comments into Reader!`);
}

function downloadStudioJson() {
  if (!studioState.lastPayload) return;
  downloadBlob(JSON.stringify(studioState.lastPayload, null, 2), 'arctic_studio_result.json', 'application/json');
}

function renderGenericRecordsTable(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return '<p style="color:var(--text-muted)">No rows.</p>';
  const preferred = ['subreddit', 'author', 'title', 'body', 'score', 'subscribers', 'total_karma', 'count', 'created_utc', 'id'];
  const allKeys = new Set();
  rows.slice(0, 20).forEach(r => { if (r && typeof r === 'object') Object.keys(r).forEach(k => allKeys.add(k)); });
  const cols = preferred.filter(k => allKeys.has(k));
  if (cols.length === 0) cols.push(...Array.from(allKeys).slice(0, 6));

  const headerHtml = cols.map(c => `<th>${escapeHtml(c)}</th>`).join('');
  const bodyHtml = rows.slice(0, 50).map(r => {
    const tds = cols.map(c => {
      let v = r[c];
      if (c === 'created_utc' && typeof v === 'number') v = formatDate(v);
      else if (typeof v === 'string' && v.length > 140) v = v.slice(0, 140) + '...';
      else if (v && typeof v === 'object') v = JSON.stringify(v).slice(0, 90);
      return `<td>${escapeHtml(v === undefined || v === null ? '' : String(v))}</td>`;
    }).join('');
    return `<tr>${tds}</tr>`;
  }).join('');

  return `
    <div style="overflow-x:auto;max-height:420px;border:1px solid var(--border-color);border-radius:var(--radius-sm);">
      <table class="studio-results-table">
        <thead><tr>${headerHtml}</tr></thead>
        <tbody>${bodyHtml}</tbody>
      </table>
    </div>
  `;
}
