/**
 * Generalized Reddit JSONL Reader & Viewer
 * Standalone, zero-dependency, client-side, free and customizable.
 */

// Application State
const state = {
  posts: [],
  comments: [],
  activeView: 'threaded', // 'threaded', 'posts', 'comments', 'analytics', 'studio'
  searchQuery: '',
  selectedSubreddit: 'all',
  selectedAuthor: 'all',
  selectedFlair: 'all',
  minScore: -9999,
  filterOnlyMedia: false,
  filterOnlyOp: false,
  sortBy: 'date-desc', // 'date-desc', 'date-asc', 'score-desc', 'score-asc', 'comments-desc'
  currentPage: 1,
  pageSize: 40,
  inspectedJsonString: '',
  prefs: {
    theme: 'dark',
    accent: '#ff4500',
    density: 'balanced',
    font: 'sans',
    showNsfw: true,
    showMeta: true,
    autoExpandMedia: true
  }
};

// DOM Elements
const el = {};

function initApp() {
  cacheDomElements();
  loadSavedPreferences();
  bindEvents();
  updateFilterOptions();
  updateStats();
  render();
}

function cacheDomElements() {
  el.body = document.body;
  el.appMain = document.getElementById('appMain');
  el.appSidebar = document.getElementById('appSidebar');
  el.mobileMenuBtn = document.getElementById('mobileMenuBtn');
  el.searchInput = document.getElementById('searchInput');
  el.viewTabs = document.querySelectorAll('.view-tab');
  el.subredditSelect = document.getElementById('subredditSelect');
  el.authorSelect = document.getElementById('authorSelect');
  el.flairSelect = document.getElementById('flairSelect');
  el.sortSelect = document.getElementById('sortSelect');
  el.minScoreInput = document.getElementById('minScoreInput');
  el.minScoreVal = document.getElementById('minScoreVal');
  el.filterOnlyMedia = document.getElementById('filterOnlyMedia');
  el.filterOnlyOp = document.getElementById('filterOnlyOp');
  el.chipCloud = document.getElementById('subredditChipCloud');
  el.dropzone = document.getElementById('dropzone');
  el.fileInput = document.getElementById('fileInput');
  el.globalDropOverlay = document.getElementById('globalDropOverlay');
  el.settingsModal = document.getElementById('settingsModal');
  el.lightboxModal = document.getElementById('lightboxModal');
  el.lightboxImg = document.getElementById('lightboxImg');
  el.backToTopBtn = document.getElementById('backToTopBtn');

  // Stats elements
  el.statTotalPosts = document.getElementById('statTotalPosts');
  el.statTotalComments = document.getElementById('statTotalComments');
  el.statTotalSubreddits = document.getElementById('statTotalSubreddits');
  el.statTotalScore = document.getElementById('statTotalScore');
}

function bindEvents() {
  // Mobile Sidebar Toggle
  if (el.mobileMenuBtn && el.appSidebar) {
    el.mobileMenuBtn.addEventListener('click', () => {
      el.appSidebar.classList.toggle('mobile-open');
    });
  }

  // Search
  el.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    state.currentPage = 1;
    render();
  });

  // View Switcher
  el.viewTabs.forEach(tab => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  const openStudioBtn = document.getElementById('openStudioBtn');
  if (openStudioBtn) {
    openStudioBtn.addEventListener('click', () => switchView('studio'));
  }

  // Filters & Sorting
  el.subredditSelect.addEventListener('change', (e) => {
    state.selectedSubreddit = e.target.value;
    state.currentPage = 1;
    updateSubredditChips();
    render();
  });

  if (el.authorSelect) {
    el.authorSelect.addEventListener('change', (e) => {
      state.selectedAuthor = e.target.value;
      state.currentPage = 1;
      render();
    });
  }

  el.flairSelect.addEventListener('change', (e) => {
    state.selectedFlair = e.target.value;
    state.currentPage = 1;
    render();
  });

  el.sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    state.currentPage = 1;
    render();
  });

  el.minScoreInput.addEventListener('input', (e) => {
    state.minScore = parseInt(e.target.value, 10);
    state.currentPage = 1;
    el.minScoreVal.textContent = state.minScore <= 0 ? 'Any' : '≥ ' + state.minScore;
    render();
  });

  el.filterOnlyMedia.addEventListener('change', (e) => {
    state.filterOnlyMedia = e.target.checked;
    state.currentPage = 1;
    render();
  });

  el.filterOnlyOp.addEventListener('change', (e) => {
    state.filterOnlyOp = e.target.checked;
    state.currentPage = 1;
    render();
  });

  // File Upload Drag & Drop (Sidebar)
  el.dropzone.addEventListener('click', () => el.fileInput.click());
  el.fileInput.addEventListener('change', handleFileSelect);

  ['dragenter', 'dragover'].forEach(name => {
    el.dropzone.addEventListener(name, (e) => {
      e.preventDefault();
      el.dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(name => {
    el.dropzone.addEventListener(name, (e) => {
      e.preventDefault();
      el.dropzone.classList.remove('dragover');
    });
  });

  el.dropzone.addEventListener('drop', (e) => {
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files.length) processFiles(files);
  });

  // Global Window Drag & Drop
  let dragCounter = 0;
  window.addEventListener('dragenter', (e) => {
    if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) {
      dragCounter++;
      el.globalDropOverlay.classList.add('active');
    }
  });
  window.addEventListener('dragleave', () => {
    dragCounter = Math.max(0, dragCounter - 1);
    if (dragCounter === 0) el.globalDropOverlay.classList.remove('active');
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragCounter = 0;
    el.globalDropOverlay.classList.remove('active');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      processFiles(e.dataTransfer.files);
    }
  });

  // Lightbox Close
  el.lightboxModal.addEventListener('click', () => {
    el.lightboxModal.classList.remove('active');
  });

  // Settings Modal
  document.getElementById('openSettingsBtn').addEventListener('click', () => openModal('settingsModal'));
  document.getElementById('closeSettingsBtn').addEventListener('click', () => closeModal('settingsModal'));

  // Paste Modal
  document.getElementById('openPasteBtn').addEventListener('click', () => openModal('pasteModal'));
  document.getElementById('sidebarPasteBtn').addEventListener('click', () => openModal('pasteModal'));
  document.getElementById('loadPastedBtn').addEventListener('click', handlePasteLoad);

  // Live Fetch Modal
  document.getElementById('sidebarFetchBtn').addEventListener('click', () => openModal('fetchModal'));
  document.getElementById('executeLiveFetchBtn').addEventListener('click', () => {
    const target = document.getElementById('liveFetchInput').value.trim();
    fetchLiveRedditData(target, document.getElementById('liveFetchStatus'));
  });
  document.getElementById('liveFetchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const target = e.target.value.trim();
      fetchLiveRedditData(target, document.getElementById('liveFetchStatus'));
    }
  });

  // Disclaimer Modal
  document.getElementById('openDisclaimerBtn').addEventListener('click', () => openModal('disclaimerModal'));
  document.getElementById('sidebarDisclaimerLink').addEventListener('click', (e) => {
    e.preventDefault();
    openModal('disclaimerModal');
  });

  // JSON Inspector Copy Button
  document.getElementById('copyInspectedJsonBtn').addEventListener('click', () => {
    if (state.inspectedJsonString) {
      navigator.clipboard.writeText(state.inspectedJsonString).then(() => {
        showToast('JSON copied to clipboard!');
      });
    }
  });

  // Close Modals on Backdrop Click
  ['settingsModal', 'pasteModal', 'fetchModal', 'jsonInspectorModal', 'disclaimerModal'].forEach(id => {
    const modal = document.getElementById(id);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(id);
      });
    }
  });

  // Theme, Density, Font selects
  document.getElementById('themeSelect').addEventListener('change', (e) => applyTheme(e.target.value));
  document.getElementById('densitySelect').addEventListener('change', (e) => applyDensity(e.target.value));
  document.getElementById('fontSelect').addEventListener('change', (e) => applyFont(e.target.value));

  // Accent color swatches
  document.querySelectorAll('.palette-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      document.querySelectorAll('.palette-swatch').forEach(s => s.classList.remove('active'));
      swatch.classList.add('active');
      applyAccent(swatch.dataset.color);
    });
  });

  // Clear Data button
  const clearBtn = document.getElementById('clearDataBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      loadDataset([], []);
      showToast('Dataset cleared');
    });
  }

  // Export Buttons
  document.getElementById('exportJsonBtn').addEventListener('click', exportFilteredJson);
  document.getElementById('exportCsvBtn').addEventListener('click', exportFilteredCsv);

  // Back to Top Scroll Button
  window.addEventListener('scroll', () => {
    el.backToTopBtn.classList.toggle('visible', window.scrollY > 400);
  });
  el.backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape') {
      el.lightboxModal.classList.remove('active');
      ['settingsModal', 'pasteModal', 'fetchModal', 'jsonInspectorModal', 'disclaimerModal'].forEach(closeModal);
      if (el.appSidebar) el.appSidebar.classList.remove('mobile-open');
      return;
    }

    if (!isTyping) {
      if (e.key === '/') {
        e.preventDefault();
        el.searchInput.focus();
      } else if (e.key === '1') switchView('threaded');
      else if (e.key === '2') switchView('posts');
      else if (e.key === '3') switchView('comments');
      else if (e.key === '4') switchView('analytics');
      else if (e.key === '5') switchView('studio');
    }
  });
}

function switchView(viewName) {
  el.viewTabs.forEach(t => t.classList.toggle('active', t.dataset.view === viewName));
  const openStudioBtn = document.getElementById('openStudioBtn');
  if (openStudioBtn) openStudioBtn.classList.toggle('active', viewName === 'studio');
  state.activeView = viewName;
  state.currentPage = 1;
  render();
}

function openModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.add('active');
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('active');
}

// File & Text Processing
function handleFileSelect(e) {
  if (e.target.files.length) processFiles(e.target.files);
  e.target.value = '';
}

function processFiles(files) {
  let pending = files.length;
  let newPosts = [];
  let newComments = [];

  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const parsed = parseRedditFile(e.target.result);
      newPosts = newPosts.concat(parsed.posts);
      newComments = newComments.concat(parsed.comments);
      pending--;
      if (pending === 0) {
        mergeDataset(newPosts, newComments);
        showToast(`Loaded ${newPosts.length} posts & ${newComments.length} comments`);
      }
    };
    reader.readAsText(file);
  });
}

function handlePasteLoad() {
  const raw = document.getElementById('pasteTextarea').value.trim();
  if (!raw) {
    showToast('Please paste JSON or JSONL content first.');
    return;
  }
  const parsed = parseRedditFile(raw);
  if (parsed.posts.length === 0 && parsed.comments.length === 0) {
    showToast('No valid Reddit post or comment objects found.');
    return;
  }
  const shouldMerge = document.getElementById('pasteAppendCheck').checked;
  if (shouldMerge) {
    mergeDataset(parsed.posts, parsed.comments);
  } else {
    loadDataset(parsed.posts, parsed.comments);
  }
  closeModal('pasteModal');
  document.getElementById('pasteTextarea').value = '';
  showToast(`Loaded ${parsed.posts.length} posts & ${parsed.comments.length} comments`);
}

function parseRedditFile(rawText) {
  const posts = [];
  const comments = [];
  const trimmed = rawText.trim();
  if (!trimmed) return { posts, comments };

  // Try parsing the entire text as a single JSON payload first (Listing, Array of Listings, or Array of items)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const whole = JSON.parse(trimmed);
      extractFromAnyJson(whole, posts, comments);
      if (posts.length > 0 || comments.length > 0) {
        return { posts, comments };
      }
    } catch (e) {
      // Fall through to JSONL line-by-line parsing
    }
  }

  const lines = trimmed.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    try {
      const obj = JSON.parse(line);
      extractFromAnyJson(obj, posts, comments);
    } catch (err) {
      // Skip malformed line
    }
  }

  return { posts, comments };
}

function extractFromAnyJson(node, posts, comments) {
  if (!node) return;

  if (Array.isArray(node)) {
    node.forEach(item => extractFromAnyJson(item, posts, comments));
    return;
  }

  if (typeof node !== 'object') return;

  // Reddit API Listing wrapper
  if (node.kind === 'Listing' && node.data && Array.isArray(node.data.children)) {
    node.data.children.forEach(child => extractFromAnyJson(child, posts, comments));
    return;
  }

  // Arctic Shift API response wrapper ({ data: [...] })
  if (!node.kind && Array.isArray(node.data)) {
    node.data.forEach(item => extractFromAnyJson(item, posts, comments));
    return;
  }

  // Reddit API Thing wrapper ({ kind: "t1" | "t3", data: {...} })
  if ((node.kind === 't3' || node.kind === 't1') && node.data && typeof node.data === 'object') {
    const item = node.data;
    classifyAndAdd(item, posts, comments);
    // Recursively extract nested replies in Reddit Listing JSON
    if (item.replies && typeof item.replies === 'object') {
      extractFromAnyJson(item.replies, posts, comments);
    }
    return;
  }

  // Direct Pushshift / Reddit JSONL object
  classifyAndAdd(node, posts, comments);
  if (node.replies && typeof node.replies === 'object') {
    extractFromAnyJson(node.replies, posts, comments);
  }
}

function classifyAndAdd(obj, posts, comments) {
  if (!obj || typeof obj !== 'object') return;
  if (obj.kind === 'more') return;

  const name = obj.name || '';
  if (name.startsWith('t3_') || (obj.title && obj.num_comments !== undefined) || (obj.selftext !== undefined && !obj.parent_id)) {
    posts.push(obj);
  } else if (name.startsWith('t1_') || obj.parent_id || obj.link_id || (obj.body && !obj.title)) {
    comments.push(obj);
  } else if (obj.title) {
    posts.push(obj);
  } else if (obj.body) {
    comments.push(obj);
  }
}

// Live Public Reddit JSON Fetcher
async function fetchLiveRedditData(inputVal, statusEl) {
  if (!inputVal) {
    if (statusEl) statusEl.innerHTML = '<span style="color:var(--warning);">Enter a subreddit (e.g. r/AskReddit), user (e.g. u/username), or thread URL.</span>';
    return;
  }

  let jsonUrl = '';
  const clean = inputVal.trim();

  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    let urlObj;
    try {
      urlObj = new URL(clean);
    } catch (e) {
      if (statusEl) statusEl.innerHTML = '<span style="color:var(--danger);">Invalid URL format.</span>';
      return;
    }
    let pathname = urlObj.pathname.replace(/\/$/, '');
    if (!pathname.endsWith('.json')) pathname += '.json';
    jsonUrl = `https://www.reddit.com${pathname}?raw_json=1`;
  } else if (clean.startsWith('r/') || clean.startsWith('/r/')) {
    const sub = clean.replace(/^\/?r\//, '').replace(/\/$/, '');
    jsonUrl = `https://www.reddit.com/r/${encodeURIComponent(sub)}/hot.json?limit=25&raw_json=1`;
  } else if (clean.startsWith('u/') || clean.startsWith('/u/') || clean.startsWith('user/')) {
    const usr = clean.replace(/^\/?(u|user)\//, '').replace(/\/$/, '');
    jsonUrl = `https://www.reddit.com/user/${encodeURIComponent(usr)}.json?limit=25&raw_json=1`;
  } else {
    // Assume subreddit name
    jsonUrl = `https://www.reddit.com/r/${encodeURIComponent(clean)}/hot.json?limit=25&raw_json=1`;
  }

  if (statusEl) statusEl.innerHTML = '⏳ Fetching live public JSON from Reddit...';

  try {
    const resp = await fetch(jsonUrl, { headers: { 'Accept': 'application/json' } });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
    const payload = await resp.json();
    const posts = [];
    const comments = [];
    extractFromAnyJson(payload, posts, comments);

    if (posts.length === 0 && comments.length === 0) {
      throw new Error('No posts or comments returned.');
    }

    mergeDataset(posts, comments);
    closeModal('fetchModal');
    if (statusEl) statusEl.textContent = '';
    showToast(`Fetched ${posts.length} posts & ${comments.length} comments!`);
  } catch (err) {
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:var(--danger);">Could not fetch directly (${escapeHtml(err.message)}). Note: Reddit may block direct browser CORS or rate-limit requests in some environments—if so, open <a href="${escapeHtml(jsonUrl)}" target="_blank" rel="noopener">the .json URL</a> in a tab, copy/save it, and paste or drop it here.</span>`;
    }
  }
}

function mergeDataset(newPosts, newComments) {
  const existingPostIds = new Set(state.posts.map(p => p.id || p.name));
  const existingCommentIds = new Set(state.comments.map(c => c.id || c.name));

  newPosts.forEach(p => {
    const key = p.id || p.name;
    if (!key || !existingPostIds.has(key)) {
      state.posts.push(p);
      if (key) existingPostIds.add(key);
    }
  });

  newComments.forEach(c => {
    const key = c.id || c.name;
    if (!key || !existingCommentIds.has(key)) {
      state.comments.push(c);
      if (key) existingCommentIds.add(key);
    }
  });

  updateFilterOptions();
  updateStats();
  render();
}

function loadDataset(posts, comments) {
  state.posts = posts.slice();
  state.comments = comments.slice();
  updateFilterOptions();
  updateStats();
  render();
}

// Update Filters in UI
function updateFilterOptions() {
  const subreddits = new Map();
  const authors = new Map();
  const flairs = new Set();

  state.posts.forEach(p => {
    if (p.subreddit) subreddits.set(p.subreddit, (subreddits.get(p.subreddit) || 0) + 1);
    if (p.author) authors.set(p.author, (authors.get(p.author) || 0) + 1);
    if (p.link_flair_text) flairs.add(p.link_flair_text);
  });
  state.comments.forEach(c => {
    if (c.subreddit) subreddits.set(c.subreddit, (subreddits.get(c.subreddit) || 0) + 1);
    if (c.author) authors.set(c.author, (authors.get(c.author) || 0) + 1);
  });

  const sortedSubs = Array.from(subreddits.entries()).sort((a, b) => b[1] - a[1]);
  el.subredditSelect.innerHTML = `<option value="all">All Subreddits (${sortedSubs.length})</option>` +
    sortedSubs.map(([sub, count]) => `<option value="${escapeHtml(sub)}">r/${escapeHtml(sub)} (${count})</option>`).join('');
  el.subredditSelect.value = subreddits.has(state.selectedSubreddit) ? state.selectedSubreddit : 'all';
  if (el.subredditSelect.value === 'all') state.selectedSubreddit = 'all';

  if (el.authorSelect) {
    const sortedAuthors = Array.from(authors.entries()).sort((a, b) => b[1] - a[1]);
    el.authorSelect.innerHTML = `<option value="all">All Authors (${sortedAuthors.length})</option>` +
      sortedAuthors.slice(0, 150).map(([auth, count]) => `<option value="${escapeHtml(auth)}">u/${escapeHtml(auth)} (${count})</option>`).join('');
    el.authorSelect.value = authors.has(state.selectedAuthor) ? state.selectedAuthor : 'all';
    if (el.authorSelect.value === 'all') state.selectedAuthor = 'all';
  }

  // Subreddit chips
  el.chipCloud.innerHTML = `<div class="chip ${state.selectedSubreddit === 'all' ? 'active' : ''}" data-sub="all">All <span class="chip-count">${state.posts.length + state.comments.length}</span></div>` +
    sortedSubs.slice(0, 20).map(([sub, count]) => `
      <div class="chip ${state.selectedSubreddit === sub ? 'active' : ''}" data-sub="${escapeHtml(sub)}">
        r/${escapeHtml(sub)} <span class="chip-count">${count}</span>
      </div>
    `).join('');

  el.chipCloud.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      state.selectedSubreddit = chip.dataset.sub;
      el.subredditSelect.value = state.selectedSubreddit;
      updateSubredditChips();
      render();
    });
  });

  // Flairs
  el.flairSelect.innerHTML = `<option value="all">All Flairs</option>` +
    Array.from(flairs).sort().map(f => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join('');
}

function updateSubredditChips() {
  el.chipCloud.querySelectorAll('.chip').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.sub === state.selectedSubreddit);
  });
}

function updateStats() {
  el.statTotalPosts.textContent = state.posts.length.toLocaleString();
  el.statTotalComments.textContent = state.comments.length.toLocaleString();

  const subs = new Set();
  let totalScore = 0;

  state.posts.forEach(p => {
    if (p.subreddit) subs.add(p.subreddit);
    if (p.score) totalScore += p.score;
  });
  state.comments.forEach(c => {
    if (c.subreddit) subs.add(c.subreddit);
    if (c.score) totalScore += c.score;
  });

  el.statTotalSubreddits.textContent = subs.size.toLocaleString();
  el.statTotalScore.textContent = (totalScore >= 0 ? '+' : '') + totalScore.toLocaleString();
}

// Rendering Core
function render() {
  if (state.activeView === 'studio') {
    if (typeof window.renderArcticStudio === 'function') {
      window.renderArcticStudio();
    }
    return;
  }

  if (state.posts.length === 0 && state.comments.length === 0) {
    el.appMain.innerHTML = renderEmptyStateHtml();
    bindWelcomeEvents();
    return;
  }

  if (state.activeView === 'analytics') {
    renderAnalytics();
    return;
  }

  const filteredPosts = filterPosts(state.posts);
  const filteredComments = filterComments(state.comments);

  if (state.activeView === 'posts') {
    renderPostsOnly(filteredPosts);
  } else if (state.activeView === 'comments') {
    renderCommentsOnly(filteredComments);
  } else {
    renderThreadedView(filteredPosts, filteredComments);
  }
}

function filterPosts(posts) {
  return posts.filter(p => {
    if (state.selectedSubreddit !== 'all' && p.subreddit !== state.selectedSubreddit) return false;
    if (state.selectedAuthor !== 'all' && p.author !== state.selectedAuthor) return false;
    if (state.selectedFlair !== 'all' && p.link_flair_text !== state.selectedFlair) return false;
    if (p.score !== undefined && p.score < state.minScore) return false;
    if (state.filterOnlyMedia && !p.media_metadata && !p.url?.match(/\.(jpg|jpeg|png|gif|webp)$/i) && !p.is_video) return false;

    if (state.searchQuery) {
      const q = state.searchQuery;
      const titleMatch = (p.title || '').toLowerCase().includes(q);
      const bodyMatch = (p.selftext || '').toLowerCase().includes(q);
      const authorMatch = (p.author || '').toLowerCase().includes(q);
      const subMatch = (p.subreddit || '').toLowerCase().includes(q);
      if (!titleMatch && !bodyMatch && !authorMatch && !subMatch) return false;
    }
    return true;
  }).sort(getSortComparator());
}

function filterComments(comments) {
  return comments.filter(c => {
    if (state.selectedSubreddit !== 'all' && c.subreddit !== state.selectedSubreddit) return false;
    if (state.selectedAuthor !== 'all' && c.author !== state.selectedAuthor) return false;
    if (c.score !== undefined && c.score < state.minScore) return false;
    if (state.filterOnlyMedia && !c.media_metadata && !c.body?.includes('i.redd.it') && !c.body?.includes('giphy|')) return false;
    if (state.filterOnlyOp && !c.is_submitter) return false;

    if (state.searchQuery) {
      const q = state.searchQuery;
      const bodyMatch = (c.body || '').toLowerCase().includes(q);
      const authorMatch = (c.author || '').toLowerCase().includes(q);
      const subMatch = (c.subreddit || '').toLowerCase().includes(q);
      const linkTitleMatch = (c.link_title || '').toLowerCase().includes(q);
      if (!bodyMatch && !authorMatch && !subMatch && !linkTitleMatch) return false;
    }
    return true;
  }).sort(getSortComparator());
}

function getSortComparator() {
  switch (state.sortBy) {
    case 'date-asc':
      return (a, b) => (a.created_utc || a.created || 0) - (b.created_utc || b.created || 0);
    case 'score-desc':
      return (a, b) => (b.score || 0) - (a.score || 0);
    case 'score-asc':
      return (a, b) => (a.score || 0) - (b.score || 0);
    case 'comments-desc':
      return (a, b) => (b.num_comments || 0) - (a.num_comments || 0);
    case 'date-desc':
    default:
      return (a, b) => (b.created_utc || b.created || 0) - (a.created_utc || a.created || 0);
  }
}

// Threaded View Builder
function renderThreadedView(posts, comments) {
  const commentsByPostId = new Map();
  comments.forEach(c => {
    let linkId = c.link_id || '';
    if (!linkId.startsWith('t3_') && linkId) linkId = 't3_' + linkId;
    if (!commentsByPostId.has(linkId)) commentsByPostId.set(linkId, []);
    commentsByPostId.get(linkId).push(c);
  });

  const renderedPostKeys = new Set();
  const threadCards = [];

  posts.forEach(post => {
    const rawId = post.id || '';
    const fullKey = post.name || ('t3_' + rawId);
    renderedPostKeys.add(fullKey);
    renderedPostKeys.add(rawId);

    const postComments = (commentsByPostId.get(fullKey) || commentsByPostId.get('t3_' + rawId) || []);
    const commentTree = buildCommentHierarchy(postComments, fullKey);

    threadCards.push(renderPostCardHtml(post, commentTree, false));
  });

  commentsByPostId.forEach((pComments, linkKey) => {
    const rawLinkId = linkKey.replace('t3_', '');
    if (renderedPostKeys.has(linkKey) || renderedPostKeys.has(rawLinkId)) return;

    const sample = pComments[0] || {};
    const synthPost = {
      id: rawLinkId,
      name: linkKey,
      title: sample.link_title || `Post thread (${linkKey})`,
      permalink: sample.link_permalink || sample.permalink || `/comments/${rawLinkId}`,
      url: sample.link_url || `https://www.reddit.com${sample.link_permalink || ''}`,
      author: sample.link_author || 'unknown',
      subreddit: sample.subreddit || 'reddit',
      score: null,
      num_comments: pComments.length,
      created_utc: sample.created_utc || 0,
      isExternalThread: true
    };

    const commentTree = buildCommentHierarchy(pComments, linkKey);
    threadCards.push(renderPostCardHtml(synthPost, commentTree, true));
  });

  if (threadCards.length === 0) {
    el.appMain.innerHTML = renderEmptyStateHtml();
    return;
  }

  const totalPages = Math.max(1, Math.ceil(threadCards.length / state.pageSize));
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pageCards = threadCards.slice(startIdx, startIdx + state.pageSize);

  el.appMain.innerHTML = `
    <div class="filter-summary-bar">
      <span>Showing <strong>${startIdx + 1}-${Math.min(startIdx + state.pageSize, threadCards.length)}</strong> of <strong>${threadCards.length}</strong> threads (${posts.length} posts, ${comments.length} comments)</span>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-sm" onclick="toggleGlobalThreads(false)">Expand All</button>
        <button class="btn btn-sm" onclick="toggleGlobalThreads(true)">Collapse All</button>
        <span>${state.selectedSubreddit !== 'all' ? 'r/' + escapeHtml(state.selectedSubreddit) : 'All subreddits'}</span>
      </div>
    </div>
    <div class="feed-container">${pageCards.join('')}</div>
    ${renderPaginationBarHtml(state.currentPage, totalPages)}
  `;
}

function buildCommentHierarchy(commentList, postLinkId) {
  const commentMap = new Map();
  const roots = [];

  commentList.forEach(c => {
    const cid = c.id || c.name?.replace('t1_', '');
    commentMap.set(cid, { data: c, children: [] });
    if (c.name) commentMap.set(c.name, commentMap.get(cid));
  });

  commentList.forEach(c => {
    const cid = c.id || c.name?.replace('t1_', '');
    const node = commentMap.get(cid);
    const parentId = c.parent_id || '';

    if (parentId === postLinkId || parentId.startsWith('t3_') || parentId === postLinkId.replace('t3_', '')) {
      roots.push(node);
    } else if (parentId.startsWith('t1_')) {
      const parentNode = commentMap.get(parentId) || commentMap.get(parentId.replace('t1_', ''));
      if (parentNode) {
        parentNode.children.push(node);
      } else {
        node.orphanParentId = parentId;
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  return roots;
}

// Render HTML for a Post Card
function renderPostCardHtml(post, commentTree, isExternal) {
  const permalink = post.permalink ? (post.permalink.startsWith('http') ? post.permalink : `https://www.reddit.com${post.permalink}`) : '#';
  const author = post.author || '[deleted]';
  const subreddit = post.subreddit || 'unknown';
  const flair = post.link_flair_text;
  const score = post.score !== null && post.score !== undefined ? post.score : null;
  const dateFormatted = formatDate(post.created_utc || post.created);
  const commentCount = post.num_comments !== undefined ? post.num_comments : (commentTree ? countTreeNodes(commentTree) : 0);
  const postKey = escapeHtml(post.id || post.name || '');

  let mediaHtml = '';
  if (post.is_gallery && post.gallery_data && post.media_metadata) {
    mediaHtml = renderGalleryHtml(post.gallery_data, post.media_metadata);
  } else if (post.media_metadata) {
    mediaHtml = renderMediaMetadataHtml(post.media_metadata);
  } else if (post.secure_media?.reddit_video || post.media?.reddit_video) {
    mediaHtml = renderVideoHtml(post.secure_media?.reddit_video || post.media?.reddit_video);
  } else if (post.url && post.url.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i)) {
    mediaHtml = `<div class="media-container"><div class="media-img-wrapper" onclick="openLightbox('${escapeHtml(post.url)}')"><img src="${escapeHtml(post.url)}" loading="lazy" alt="Post media"/></div></div>`;
  }

  const crosspostHtml = Array.isArray(post.crosspost_parent_list) && post.crosspost_parent_list.length > 0
    ? renderCrosspostHtml(post.crosspost_parent_list[0])
    : '';
  const pollHtml = post.poll_data ? renderPollHtml(post.poll_data) : '';
  const metaPillsHtml = renderMetaPillsHtml(post);

  const selftextHtml = post.selftext ? `<div class="card-body">${renderMarkdown(post.selftext)}</div>` : '';

  let commentsHtml = '';
  if (commentTree && commentTree.length > 0) {
    const renderedNodes = commentTree.map(node => renderCommentTreeNodeHtml(node, 0, author)).join('');
    commentsHtml = `
      <div class="threaded-comments-area">
        <div class="thread-summary-header">
          <span>💬 Threaded Comments (${countTreeNodes(commentTree)} in view)</span>
          <button class="btn btn-sm" onclick="toggleAllReplies('${postKey}')">Toggle All</button>
        </div>
        <div id="thread-${postKey}">${renderedNodes}</div>
      </div>
    `;
  } else if (!isExternal) {
    commentsHtml = `<div class="threaded-comments-area" style="color:var(--text-muted);font-size:12px;font-style:italic;">No comments in this dataset for this post.</div>`;
  }

  return `
    <div class="reddit-card" id="post-${postKey}">
      <div class="card-meta">
        <a class="subreddit-badge" href="https://www.reddit.com/r/${escapeHtml(subreddit)}" target="_blank" rel="noopener">r/${escapeHtml(subreddit)}</a>
        <span>•</span>
        <span>Posted by <a class="author-badge" href="https://www.reddit.com/user/${escapeHtml(author)}" target="_blank" rel="noopener">u/${escapeHtml(author)}</a></span>
        <span>•</span>
        <span>${dateFormatted}</span>
        ${isExternal ? '<span class="tag-badge" title="Imported from comment context">Referenced Post</span>' : ''}
        ${post.over_18 ? '<span class="nsfw-badge">NSFW</span>' : ''}
        ${flair ? `<span class="flair-badge" style="${post.link_flair_background_color ? 'background-color:' + post.link_flair_background_color + ';' : ''}">${escapeHtml(flair)}</span>` : ''}
        ${metaPillsHtml}
      </div>

      <h2 class="post-title">
        <a href="${escapeHtml(permalink)}" target="_blank" rel="noopener">${highlightText(escapeHtml(post.title || 'Untitled Post'))}</a>
      </h2>

      ${selftextHtml}
      ${mediaHtml}
      ${crosspostHtml}
      ${pollHtml}

      <div class="card-actions">
        ${score !== null ? `<div class="action-item">▲ <strong>${score}</strong> score</div>` : ''}
        <div class="action-item">💬 <strong>${commentCount}</strong> comments</div>
        <a class="action-item" href="${escapeHtml(permalink)}" target="_blank" rel="noopener">↗ View on Reddit</a>
        <div class="action-item" onclick="copyLink('${escapeHtml(permalink)}')">📋 Copy Link</div>
        <div class="action-item" onclick="inspectPostJson('${postKey}')">{ } Inspect JSON</div>
      </div>

      ${commentsHtml}
    </div>
  `;
}

// Render Recursive Comment Tree
function renderCommentTreeNodeHtml(node, depth, postAuthor) {
  const comment = node.data;
  const author = comment.author || '[deleted]';
  const isOp = comment.is_submitter || (postAuthor && author === postAuthor);
  const score = comment.score !== undefined ? comment.score : 0;
  const dateFormatted = formatDate(comment.created_utc || comment.created);
  const permalink = comment.permalink ? `https://www.reddit.com${comment.permalink}` : '#';
  const cid = escapeHtml(comment.id || comment.name?.replace('t1_', '') || 'cmt');
  const depthClass = `depth-${depth % 6}`;

  let mediaHtml = '';
  if (comment.media_metadata) {
    mediaHtml = renderMediaMetadataHtml(comment.media_metadata);
  }

  const repliesHtml = node.children.length > 0 ? `
    <div class="comment-children">
      ${node.children.map(child => renderCommentTreeNodeHtml(child, depth + 1, postAuthor)).join('')}
    </div>
  ` : '';

  const parentNotice = node.orphanParentId ? `
    <span class="tag-badge" title="Parent comment is outside this dump" style="cursor:help;">
      ↳ Reply to ${escapeHtml(node.orphanParentId)}
    </span>
  ` : '';

  return `
    <div class="comment-node ${depthClass}" id="comment-${cid}">
      <div class="thread-line" onclick="toggleCommentCollapse('${cid}')" title="Collapse branch"></div>
      
      <div class="comment-content-wrap">
        <div class="comment-box" id="box-${cid}">
          <div class="comment-meta">
            <span class="comment-collapse-toggle" onclick="toggleCommentCollapse('${cid}')">[-]</span>
            <a class="author-badge" href="https://www.reddit.com/user/${escapeHtml(author)}" target="_blank" rel="noopener">u/${escapeHtml(author)}</a>
            ${isOp ? '<span class="op-badge">OP</span>' : ''}
            <span>•</span>
            <span>▲ ${score}</span>
            <span>•</span>
            <span>${dateFormatted}</span>
            ${renderMetaPillsHtml(comment)}
            ${parentNotice}
            ${comment.parent_id?.startsWith('t1_') ? `
              <button class="btn btn-sm" style="padding:1px 5px;font-size:10.5px;" onclick="jumpToComment('${escapeHtml(comment.parent_id.replace('t1_', ''))}')">
                ↑ Parent
              </button>
            ` : ''}
          </div>

          <div class="comment-body">
            ${renderMarkdown(comment.body || '')}
            ${mediaHtml}
          </div>

          <div class="card-actions" style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--border-color);font-size:11px;">
            <a class="action-item" href="${escapeHtml(permalink)}" target="_blank" rel="noopener">↗ Reddit</a>
            <div class="action-item" onclick="copyLink('${escapeHtml(permalink)}')">📋 Link</div>
            <div class="action-item" onclick="inspectCommentJson('${cid}')">{ } Inspect</div>
          </div>
        </div>
      </div>

      ${repliesHtml}
    </div>
  `;
}

function countTreeNodes(tree) {
  let count = 0;
  function walk(nodes) {
    nodes.forEach(n => {
      count++;
      if (n.children && n.children.length) walk(n.children);
    });
  }
  walk(tree);
  return count;
}

// Media Metadata Parser
function renderMediaMetadataHtml(metadata) {
  if (!metadata || typeof metadata !== 'object') return '';
  const items = [];

  Object.values(metadata).forEach(item => {
    if (!item) return;

    if (item.e === 'AnimatedImage' || item.m === 'image/gif' || item.id?.startsWith('giphy|')) {
      const gifUrl = item.s?.gif || item.s?.mp4 || (item.p && item.p[item.p.length - 1]?.u);
      if (gifUrl) {
        const cleanUrl = unescapeHtmlUrl(gifUrl);
        items.push(`
          <div class="media-img-wrapper" onclick="openLightbox('${escapeHtml(cleanUrl)}')">
            <img src="${escapeHtml(cleanUrl)}" loading="lazy" alt="Reddit GIF" />
          </div>
        `);
      }
    } else if (item.e === 'Image' || item.s?.u || item.m?.startsWith('image/')) {
      const srcUrl = item.s?.u || (item.p && item.p[item.p.length - 1]?.u);
      if (srcUrl) {
        const cleanUrl = unescapeHtmlUrl(srcUrl);
        items.push(`
          <div class="media-img-wrapper" onclick="openLightbox('${escapeHtml(cleanUrl)}')">
            <img src="${escapeHtml(cleanUrl)}" loading="lazy" alt="Reddit Image Attachment" />
          </div>
        `);
      }
    }
  });

  return items.length ? `<div class="media-container">${items.join('')}</div>` : '';
}

function unescapeHtmlUrl(url) {
  return url.replace(/&amp;/g, '&');
}

// Markdown Parser
function renderMarkdown(md) {
  if (!md) return '';

  let html = escapeHtml(md);

  // Code blocks
  html = html.replace(/```([\s\S]*?)```/g, (match, code) => `<pre><code>${code}</code></pre>`);
  html = html.replace(/`([^`]+)`/g, (match, code) => `<code>${code}</code>`);

  // Reddit Spoilers >!spoiler!<
  html = html.replace(/&gt;!([\s\S]*?)!&lt;/g, '<span class="spoiler-text" onclick="this.classList.toggle(\'revealed\')" title="Click to reveal spoiler">$1</span>');

  // Blockquotes
  html = html.replace(/^&gt;\s?(.*)$/gm, '<blockquote>$1</blockquote>');

  // Bold & Italic
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // Subreddit & User mentions: r/subreddit, u/username
  html = html.replace(/\b(r\/([A-Za-z0-9_]+))\b/g, '<a href="https://www.reddit.com/r/$2" target="_blank" rel="noopener">$1</a>');
  html = html.replace(/\b(u\/([A-Za-z0-9_-]+))\b/g, '<a href="https://www.reddit.com/user/$2" target="_blank" rel="noopener">$1</a>');

  // Markdown links [text](url)
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  // Auto-hyperlink bare URLs
  html = html.replace(/(^|[^"'])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');

  // Inline GIPHY markdown tags
  html = html.replace(/!\[gif\]\(giphy\|([^)]+)\)/g, (match, id) => {
    return `<div class="tag-badge" style="margin:4px 0;">[GIF: giphy|${id}]</div>`;
  });

  // Paragraphs & Newlines
  html = html.replace(/\n\n+/g, '</p><p>');
  html = html.replace(/\n/g, '<br/>');

  html = `<p>${html}</p>`;
  return highlightHtmlTextNodes(html);
}

function highlightText(escapedStr) {
  if (!state.searchQuery) return escapedStr;
  const escapedQuery = escapeRegExp(escapeHtml(state.searchQuery));
  if (!escapedQuery) return escapedStr;
  const re = new RegExp(`(${escapedQuery})`, 'gi');
  return escapedStr.replace(re, '<mark class="search-hl">$1</mark>');
}

function highlightHtmlTextNodes(htmlStr) {
  if (!state.searchQuery) return htmlStr;
  const escapedQuery = escapeRegExp(escapeHtml(state.searchQuery));
  if (!escapedQuery) return htmlStr;
  const re = new RegExp(`(${escapedQuery})`, 'gi');
  // Only replace text outside of HTML tags
  return htmlStr.replace(/(<[^>]+>)|([^<]+)/g, (match, tag, text) => {
    if (tag) return tag;
    return text.replace(re, '<mark class="search-hl">$1</mark>');
  });
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Rich Schema Helpers (Galleries, Crossposts, Polls, Videos, _meta)
function renderMetaPillsHtml(item) {
  const pills = [];
  if (item.stickied) pills.push('<span class="meta-pill">📌 Pinned</span>');
  if (item.locked) pills.push('<span class="meta-pill warn">🔒 Locked</span>');
  if (item.spoiler) pills.push('<span class="meta-pill warn">⚠️ Spoiler</span>');
  if (item.distinguished === 'moderator') pills.push('<span class="meta-pill">🛡️ Mod</span>');
  else if (item.distinguished === 'admin') pills.push('<span class="meta-pill danger">⭐ Admin</span>');
  if (item.removed_by_category) pills.push(`<span class="meta-pill danger">🚫 ${escapeHtml(item.removed_by_category)}</span>`);

  const m = item._meta;
  if (m && typeof m === 'object') {
    const tip = m.retrieved_2nd_on ? `2nd archive capture: ${formatDate(m.retrieved_2nd_on)}` : 'Archive metadata';
    if (m.is_edited) pills.push(`<span class="meta-pill" title="${escapeHtml(tip)}">✏️ Edited</span>`);
    if (m.was_deleted_later) pills.push(`<span class="meta-pill danger" title="${escapeHtml(tip)}">🗑️ Deleted Later</span>`);
    if (m.was_initially_deleted) pills.push(`<span class="meta-pill" title="${escapeHtml(tip)}">♻️ Restored</span>`);
    if (m.removal_type) pills.push(`<span class="meta-pill warn" title="${escapeHtml(tip)}">Removal: ${escapeHtml(m.removal_type)}</span>`);
  }
  return pills.join(' ');
}

function renderGalleryHtml(galleryData, mediaMetadata) {
  if (!galleryData || !Array.isArray(galleryData.items) || !mediaMetadata) return '';
  const imgs = [];
  galleryData.items.forEach(entry => {
    const meta = mediaMetadata[entry.media_id];
    if (!meta) return;
    const rawUrl = meta.s?.u || meta.s?.gif || (meta.p && meta.p[meta.p.length - 1]?.u);
    if (!rawUrl) return;
    const cleanUrl = unescapeHtmlUrl(rawUrl);
    const caption = entry.caption ? `<div style="padding:4px 8px;font-size:11px;color:var(--text-secondary);">${escapeHtml(entry.caption)}</div>` : '';
    imgs.push(`
      <div class="media-img-wrapper" onclick="openLightbox('${escapeHtml(cleanUrl)}')">
        <img src="${escapeHtml(cleanUrl)}" loading="lazy" alt="Gallery Image" />
        ${caption}
      </div>
    `);
  });
  return imgs.length ? `<div class="gallery-grid">${imgs.join('')}</div>` : '';
}

function renderCrosspostHtml(parent) {
  if (!parent || typeof parent !== 'object') return '';
  const permalink = parent.permalink ? `https://www.reddit.com${parent.permalink}` : '#';
  const bodyPreview = parent.selftext ? `<div style="font-size:12px;color:var(--text-secondary);margin-top:6px;">${renderMarkdown(parent.selftext.slice(0, 400) + (parent.selftext.length > 400 ? '...' : ''))}</div>` : '';
  return `
    <div class="crosspost-box">
      <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px;">
        🔀 Crossposted from <strong>r/${escapeHtml(parent.subreddit || 'unknown')}</strong> by u/${escapeHtml(parent.author || '[deleted]')} • ▲ ${parent.score || 0}
      </div>
      <div style="font-weight:700;font-size:13px;">
        <a href="${escapeHtml(permalink)}" target="_blank" rel="noopener">${escapeHtml(parent.title || 'Crossposted Thread')}</a>
      </div>
      ${bodyPreview}
    </div>
  `;
}

function renderPollHtml(poll) {
  if (!poll || !Array.isArray(poll.options)) return '';
  const totalVotes = poll.total_vote_count || poll.options.reduce((sum, o) => sum + (o.vote_count || 0), 0) || 1;
  const rows = poll.options.map(opt => {
    const votes = opt.vote_count || 0;
    const pct = Math.round((votes / totalVotes) * 100);
    return `
      <div class="bar-row" style="margin-bottom:4px;">
        <div class="bar-label" style="width:180px;" title="${escapeHtml(opt.text)}">${escapeHtml(opt.text)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        <div class="bar-val" style="width:70px;">${votes} (${pct}%)</div>
      </div>
    `;
  }).join('');
  return `
    <div class="poll-box">
      <div style="font-size:12px;font-weight:700;">📊 Poll (${poll.total_vote_count || 0} votes)</div>
      ${rows}
    </div>
  `;
}

function renderVideoHtml(video) {
  if (!video || !video.fallback_url) return '';
  const url = unescapeHtmlUrl(video.fallback_url);
  return `
    <div class="media-container">
      <div class="media-img-wrapper">
        <video controls preload="metadata" src="${escapeHtml(url)}"></video>
      </div>
    </div>
  `;
}

function renderPaginationBarHtml(page, totalPages) {
  if (totalPages <= 1) return '';
  return `
    <div class="pagination-bar">
      <button class="btn btn-sm" ${page <= 1 ? 'disabled' : ''} onclick="goToPage(${page - 1})">← Prev</button>
      <span style="font-size:12.5px;color:var(--text-secondary);">Page <strong>${page}</strong> of <strong>${totalPages}</strong></span>
      <button class="btn btn-sm" ${page >= totalPages ? 'disabled' : ''} onclick="goToPage(${page + 1})">Next →</button>
    </div>
  `;
}

function goToPage(page) {
  state.currentPage = Math.max(1, page);
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Posts Only View
function renderPostsOnly(posts) {
  if (posts.length === 0) {
    el.appMain.innerHTML = renderEmptyStateHtml();
    return;
  }

  const totalPages = Math.max(1, Math.ceil(posts.length / state.pageSize));
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pagePosts = posts.slice(startIdx, startIdx + state.pageSize);

  const cardsHtml = pagePosts.map(post => renderPostCardHtml(post, null, false)).join('');
  el.appMain.innerHTML = `
    <div class="filter-summary-bar">
      <span>Showing <strong>${startIdx + 1}-${Math.min(startIdx + state.pageSize, posts.length)}</strong> of <strong>${posts.length}</strong> posts</span>
      <span>${state.selectedSubreddit !== 'all' ? 'r/' + escapeHtml(state.selectedSubreddit) : 'All subreddits'}</span>
    </div>
    <div class="feed-container">${cardsHtml}</div>
    ${renderPaginationBarHtml(state.currentPage, totalPages)}
  `;
}

// Comments Only View
function renderCommentsOnly(comments) {
  if (comments.length === 0) {
    el.appMain.innerHTML = renderEmptyStateHtml();
    return;
  }

  const totalPages = Math.max(1, Math.ceil(comments.length / state.pageSize));
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pageComments = comments.slice(startIdx, startIdx + state.pageSize);

  const cardsHtml = pageComments.map(c => {
    const author = c.author || '[deleted]';
    const sub = c.subreddit || 'unknown';
    const permalink = c.permalink ? `https://www.reddit.com${c.permalink}` : '#';
    const dateFormatted = formatDate(c.created_utc || c.created);
    const cid = escapeHtml(c.id || c.name?.replace('t1_', '') || '');

    let mediaHtml = '';
    if (c.media_metadata) mediaHtml = renderMediaMetadataHtml(c.media_metadata);

    const postContext = c.link_title ? `
      <div style="font-size:12px;margin-bottom:8px;padding:6px 10px;background:var(--bg-subtle);border-radius:4px;">
        <span style="color:var(--text-muted);">Commented on:</span> 
        <a href="${c.link_permalink ? 'https://www.reddit.com' + escapeHtml(c.link_permalink) : permalink}" target="_blank" rel="noopener" style="font-weight:600;">
          ${highlightText(escapeHtml(c.link_title))}
        </a>
      </div>
    ` : '';

    return `
      <div class="reddit-card" id="comment-${cid}">
        ${postContext}
        <div class="card-meta">
          <a class="subreddit-badge" href="https://www.reddit.com/r/${escapeHtml(sub)}" target="_blank" rel="noopener">r/${escapeHtml(sub)}</a>
          <span>•</span>
          <span>By <a class="author-badge" href="https://www.reddit.com/user/${escapeHtml(author)}" target="_blank" rel="noopener">u/${escapeHtml(author)}</a></span>
          <span>•</span>
          <span>▲ ${c.score || 0}</span>
          <span>•</span>
          <span>${dateFormatted}</span>
          ${c.is_submitter ? '<span class="op-badge">OP</span>' : ''}
          ${c.depth !== undefined ? `<span class="tag-badge">Depth ${c.depth}</span>` : ''}
          ${renderMetaPillsHtml(c)}
        </div>

        <div class="card-body">
          ${renderMarkdown(c.body || '')}
          ${mediaHtml}
        </div>

        <div class="card-actions">
          <a class="action-item" href="${escapeHtml(permalink)}" target="_blank" rel="noopener">↗ View on Reddit</a>
          <div class="action-item" onclick="copyLink('${escapeHtml(permalink)}')">📋 Copy Link</div>
          <div class="action-item" onclick="inspectCommentJson('${cid}')">{ } Inspect JSON</div>
        </div>
      </div>
    `;
  }).join('');

  el.appMain.innerHTML = `
    <div class="filter-summary-bar">
      <span>Showing <strong>${startIdx + 1}-${Math.min(startIdx + state.pageSize, comments.length)}</strong> of <strong>${comments.length}</strong> comments</span>
      <span>${state.selectedSubreddit !== 'all' ? 'r/' + escapeHtml(state.selectedSubreddit) : 'All subreddits'}</span>
    </div>
    <div class="feed-container">${cardsHtml}</div>
    ${renderPaginationBarHtml(state.currentPage, totalPages)}
  `;
}

// Analytics View
function renderAnalytics() {
  const subCounts = {};
  const authorCounts = {};
  let totalUpvotes = 0;
  let commentsWithMedia = 0;
  let maxDepth = 0;

  state.posts.forEach(p => {
    if (p.subreddit) subCounts[p.subreddit] = (subCounts[p.subreddit] || 0) + 1;
    if (p.author) authorCounts[p.author] = (authorCounts[p.author] || 0) + 1;
    totalUpvotes += (p.score || 0);
  });

  state.comments.forEach(c => {
    if (c.subreddit) subCounts[c.subreddit] = (subCounts[c.subreddit] || 0) + 1;
    if (c.author) authorCounts[c.author] = (authorCounts[c.author] || 0) + 1;
    totalUpvotes += (c.score || 0);
    if (c.media_metadata) commentsWithMedia++;
    if (c.depth !== undefined && c.depth > maxDepth) maxDepth = c.depth;
  });

  const sortedSubs = Object.entries(subCounts).sort((a, b) => b[1] - a[1]);
  const maxSubCount = sortedSubs.length ? sortedSubs[0][1] : 1;

  const subBarsHtml = sortedSubs.slice(0, 15).map(([sub, count]) => {
    const pct = Math.round((count / maxSubCount) * 100);
    return `
      <div class="bar-row">
        <div class="bar-label" title="r/${escapeHtml(sub)}">r/${escapeHtml(sub)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        <div class="bar-val">${count}</div>
      </div>
    `;
  }).join('');

  const sortedAuthors = Object.entries(authorCounts).sort((a, b) => b[1] - a[1]);
  const maxAuthorCount = sortedAuthors.length ? sortedAuthors[0][1] : 1;

  const authorBarsHtml = sortedAuthors.slice(0, 10).map(([auth, count]) => {
    const pct = Math.round((count / maxAuthorCount) * 100);
    return `
      <div class="bar-row">
        <div class="bar-label" title="u/${escapeHtml(auth)}">u/${escapeHtml(auth)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        <div class="bar-val">${count}</div>
      </div>
    `;
  }).join('');

  el.appMain.innerHTML = `
    <div class="analytics-grid">
      <div class="analytics-card" style="grid-column: 1 / -1;">
        <h3>📊 Dataset Overview</h3>
        <div style="display:flex;gap:20px;flex-wrap:wrap;">
          <div><strong>Total Records:</strong> ${state.posts.length + state.comments.length}</div>
          <div><strong>Posts:</strong> ${state.posts.length}</div>
          <div><strong>Comments:</strong> ${state.comments.length}</div>
          <div><strong>Subreddits:</strong> ${Object.keys(subCounts).length}</div>
          <div><strong>Authors:</strong> ${Object.keys(authorCounts).length}</div>
          <div><strong>Cumulative Karma:</strong> ${totalUpvotes}</div>
          <div><strong>Comments with Media:</strong> ${commentsWithMedia}</div>
          <div><strong>Max Thread Depth:</strong> ${maxDepth} levels</div>
        </div>
      </div>

      <div class="analytics-card">
        <h3>🏆 Top Active Subreddits</h3>
        <div>${subBarsHtml || '<span style="color:var(--text-muted)">No data</span>'}</div>
      </div>

      <div class="analytics-card">
        <h3>👤 Top Authors</h3>
        <div>${authorBarsHtml || '<span style="color:var(--text-muted)">No data</span>'}</div>
      </div>
    </div>
  `;
}

function renderEmptyStateHtml() {
  if (state.posts.length === 0 && state.comments.length === 0) {
    return `
      <div class="welcome-panel">
        <div class="welcome-header">
          <div style="font-size:48px;margin-bottom:10px;">📥</div>
          <h2 style="font-size:22px;color:var(--text-primary);margin-bottom:8px;">Open Reddit JSONL &amp; JSON Viewer</h2>
          <p style="font-size:13.5px;color:var(--text-secondary);max-width:540px;margin:0 auto;line-height:1.6;">
            Inspect any Reddit <code>.jsonl</code>, <code>.ndjson</code>, or <code>.json</code> export locally in your browser with full comment threading, hyperlinked entities, rich media, and custom themes.
          </p>
        </div>

        <div class="welcome-actions-grid">
          <div class="welcome-action-card">
            <div style="font-size:24px;">📂</div>
            <h4 style="font-size:14px;">1. Drop or Select Files</h4>
            <p style="font-size:12px;color:var(--text-secondary);flex:1;">Drag &amp; drop files anywhere on this window, or browse your device for posts &amp; comments files.</p>
            <button class="btn btn-primary" onclick="document.getElementById('fileInput').click()">Select Local Files</button>
          </div>

          <div class="welcome-action-card">
            <div style="font-size:24px;">📋</div>
            <h4 style="font-size:14px;">2. Paste JSON / JSONL</h4>
            <p style="font-size:12px;color:var(--text-secondary);flex:1;">Paste raw JSONL lines or an API Listing JSON response directly from your clipboard.</p>
            <button class="btn" onclick="openModal('pasteModal')">Paste Raw Text</button>
          </div>

          <div class="welcome-action-card">
            <div style="font-size:24px;">🌐</div>
            <h4 style="font-size:14px;">3. Fetch Public Reddit</h4>
            <p style="font-size:12px;color:var(--text-secondary);flex:1;">Load any public subreddit (<code>r/...</code>), user, or thread URL via Reddit's public JSON endpoint.</p>
            <div class="live-fetch-row">
              <input type="text" class="input-control" id="welcomeFetchInput" placeholder="r/technology">
              <button class="btn btn-primary" id="welcomeFetchBtn">Go</button>
            </div>
            <div id="welcomeFetchStatus" style="font-size:11px;margin-top:4px;"></div>
          </div>
        </div>

        <div style="text-align:center;font-size:12px;color:var(--text-muted);border-top:1px solid var(--border-color);padding-top:14px;">
          Shortcuts: <kbd>/</kbd> Search • <kbd>1-4</kbd> Switch Views • <kbd>Esc</kbd> Close Modals •
          <a href="#" onclick="event.preventDefault();openModal('disclaimerModal')">⚖️ Intended Use &amp; Legal Disclaimer</a>
        </div>
      </div>
    `;
  }

  return `
    <div style="text-align:center;padding:60px 20px;color:var(--text-muted);">
      <div style="font-size:40px;margin-bottom:12px;">🔍</div>
      <h3 style="font-size:18px;color:var(--text-primary);margin-bottom:8px;">No matching records found</h3>
      <p style="font-size:13px;max-width:400px;margin:0 auto 20px auto;">Try clearing search filters or uploading additional Reddit JSONL files.</p>
      <button class="btn btn-primary" onclick="resetFilters()">Reset Filters</button>
    </div>
  `;
}

function bindWelcomeEvents() {
  const btn = document.getElementById('welcomeFetchBtn');
  const inp = document.getElementById('welcomeFetchInput');
  const status = document.getElementById('welcomeFetchStatus');
  if (btn && inp) {
    btn.addEventListener('click', () => fetchLiveRedditData(inp.value.trim(), status));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') fetchLiveRedditData(inp.value.trim(), status);
    });
  }
}

function resetFilters() {
  state.searchQuery = '';
  state.selectedSubreddit = 'all';
  state.selectedAuthor = 'all';
  state.selectedFlair = 'all';
  state.minScore = -9999;
  state.filterOnlyMedia = false;
  state.filterOnlyOp = false;

  el.searchInput.value = '';
  el.subredditSelect.value = 'all';
  if (el.authorSelect) el.authorSelect.value = 'all';
  el.flairSelect.value = 'all';
  el.minScoreInput.value = 0;
  el.minScoreVal.textContent = 'Any';
  el.filterOnlyMedia.checked = false;
  el.filterOnlyOp.checked = false;

  updateSubredditChips();
  render();
}

// Interactivity Helpers
function toggleCommentCollapse(cid) {
  const node = document.getElementById(`comment-${cid}`);
  if (node) {
    node.classList.toggle('collapsed');
    const toggle = node.querySelector(':scope > .comment-content-wrap .comment-collapse-toggle');
    if (toggle) toggle.textContent = node.classList.contains('collapsed') ? '[+]' : '[-]';
  }
}

function toggleAllReplies(postId) {
  const container = document.getElementById(`thread-${postId}`);
  if (!container) return;
  const nodes = container.querySelectorAll('.comment-node');
  const anyCollapsed = Array.from(nodes).some(n => n.classList.contains('collapsed'));
  nodes.forEach(n => {
    n.classList.toggle('collapsed', !anyCollapsed);
    const toggle = n.querySelector(':scope > .comment-content-wrap .comment-collapse-toggle');
    if (toggle) toggle.textContent = !anyCollapsed ? '[+]' : '[-]';
  });
}

function toggleGlobalThreads(collapse) {
  const nodes = document.querySelectorAll('.comment-node');
  nodes.forEach(n => {
    n.classList.toggle('collapsed', collapse);
    const toggle = n.querySelector(':scope > .comment-content-wrap .comment-collapse-toggle');
    if (toggle) toggle.textContent = collapse ? '[+]' : '[-]';
  });
}

function jumpToComment(targetCid) {
  const targetNode = document.getElementById(`comment-${targetCid}`);
  if (targetNode) {
    targetNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const box = document.getElementById(`box-${targetCid}`);
    if (box) {
      box.classList.add('flash-highlight');
      setTimeout(() => box.classList.remove('flash-highlight'), 2200);
    }
  } else {
    showToast(`Parent comment ${targetCid} is not present in this dataset.`);
  }
}

function openLightbox(url) {
  el.lightboxImg.src = url;
  el.lightboxModal.classList.add('active');
}

function copyLink(url) {
  navigator.clipboard.writeText(url).then(() => {
    showToast('Reddit permalink copied to clipboard!');
  }).catch(() => {
    prompt('Copy URL:', url);
  });
}

function inspectPostJson(id) {
  const p = state.posts.find(item => item.id === id || item.name === id || ('t3_' + item.id) === id);
  if (p) {
    openJsonInspector(`Post JSON (${p.name || p.id || 'item'})`, p);
  } else {
    showToast('Referenced post metadata only (full post object not in dataset).');
  }
}

function inspectCommentJson(id) {
  const c = state.comments.find(item => item.id === id || item.name === id || item.name === 't1_' + id);
  if (c) {
    openJsonInspector(`Comment JSON (${c.name || c.id || 'item'})`, c);
  }
}

function openJsonInspector(title, obj) {
  state.inspectedJsonString = JSON.stringify(obj, null, 2);
  document.getElementById('jsonInspectorTitle').textContent = title;
  document.getElementById('jsonInspectorPre').textContent = state.inspectedJsonString;
  openModal('jsonInspectorModal');
}

function showToast(msg) {
  let toast = document.getElementById('appToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'appToast';
    toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:var(--accent);color:#fff;padding:10px 18px;border-radius:8px;font-weight:600;font-size:13px;z-index:9999;box-shadow:0 4px 12px rgba(0,0,0,0.3);transition:all 0.3s;opacity:0;transform:translateY(10px);pointer-events:none;';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  toast.style.transform = 'translateY(0)';
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
  }, 2600);
}

// Exporting
function exportFilteredJson() {
  const data = {
    posts: filterPosts(state.posts),
    comments: filterComments(state.comments)
  };
  downloadBlob(JSON.stringify(data, null, 2), 'reddit_export.json', 'application/json');
}

function exportFilteredCsv() {
  const posts = filterPosts(state.posts);
  const comments = filterComments(state.comments);

  const rows = [['Type', 'ID', 'Subreddit', 'Author', 'Score', 'Title/Body', 'Date', 'Permalink']];
  posts.forEach(p => {
    rows.push(['Post', p.id || p.name, p.subreddit, p.author, p.score, `"${(p.title || '').replace(/"/g, '""')}"`, formatDate(p.created_utc), p.permalink]);
  });
  comments.forEach(c => {
    rows.push(['Comment', c.id || c.name, c.subreddit, c.author, c.score, `"${(c.body || '').replace(/"/g, '""')}"`, formatDate(c.created_utc), c.permalink]);
  });

  const csvContent = rows.map(r => r.join(',')).join('\n');
  downloadBlob(csvContent, 'reddit_export.csv', 'text/csv');
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Appearance / Theme Helpers
function applyTheme(theme) {
  state.prefs.theme = theme;
  el.body.setAttribute('data-theme', theme);
  savePreferences();
}

function applyDensity(density) {
  state.prefs.density = density;
  el.body.setAttribute('data-density', density);
  savePreferences();
}

function applyFont(font) {
  state.prefs.font = font;
  let fontValue = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  if (font === 'serif') fontValue = "Georgia, Cambria, 'Times New Roman', serif";
  else if (font === 'mono') fontValue = "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";
  document.documentElement.style.setProperty('--font-family', fontValue);
  savePreferences();
}

function applyAccent(color) {
  state.prefs.accent = color;
  document.documentElement.style.setProperty('--accent', color);
  document.documentElement.style.setProperty('--accent-hover', adjustColorBrightness(color, -15));
  document.documentElement.style.setProperty('--accent-light', hexToRgba(color, 0.15));
  savePreferences();
}

function savePreferences() {
  try {
    localStorage.setItem('reddit_viewer_prefs', JSON.stringify(state.prefs));
  } catch (e) {}
}

function loadSavedPreferences() {
  try {
    const saved = localStorage.getItem('reddit_viewer_prefs');
    if (saved) {
      Object.assign(state.prefs, JSON.parse(saved));
    }
  } catch (e) {}

  applyTheme(state.prefs.theme || 'dark');
  applyDensity(state.prefs.density || 'balanced');
  applyFont(state.prefs.font || 'sans');
  applyAccent(state.prefs.accent || '#ff4500');

  const themeSel = document.getElementById('themeSelect');
  if (themeSel) themeSel.value = state.prefs.theme;
  const denSel = document.getElementById('densitySelect');
  if (denSel) denSel.value = state.prefs.density;
  const fontSel = document.getElementById('fontSelect');
  if (fontSel) fontSel.value = state.prefs.font;

  document.querySelectorAll('.palette-swatch').forEach(s => {
    s.classList.toggle('active', s.dataset.color === state.prefs.accent);
  });
}

// Utilities
function escapeHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(epoch) {
  if (!epoch) return 'Unknown date';
  const ms = epoch > 10000000000 ? epoch : epoch * 1000;
  const d = new Date(ms);
  if (isNaN(d.getTime())) return 'Unknown date';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16) || 255;
  const g = parseInt(hex.slice(3, 5), 16) || 69;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function adjustColorBrightness(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16),
      amt = Math.round(2.55 * percent),
      R = (num >> 16) + amt,
      B = (num >> 8 & 0x00FF) + amt,
      G = (num & 0x0000FF) + amt;
  return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 + (B < 255 ? B < 1 ? 0 : B : 255) * 0x100 + (G < 255 ? G < 1 ? 0 : G : 255)).toString(16).slice(1);
}

// Run Initialization on DOM Ready
document.addEventListener('DOMContentLoaded', initApp);
