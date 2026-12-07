/**
 * Generalized Reddit JSONL Reader & Viewer
 * Standalone, zero-dependency, free and customizable.
 */

// Application State
const state = {
  posts: [],
  comments: [],
  activeView: 'threaded', // 'threaded', 'posts', 'comments', 'analytics'
  searchQuery: '',
  selectedSubreddit: 'all',
  selectedFlair: 'all',
  minScore: -9999,
  filterOnlyMedia: false,
  filterOnlyOp: false,
  sortBy: 'date-desc', // 'date-desc', 'date-asc', 'score-desc', 'score-asc', 'comments-desc'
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
  el.searchInput = document.getElementById('searchInput');
  el.viewTabs = document.querySelectorAll('.view-tab');
  el.subredditSelect = document.getElementById('subredditSelect');
  el.flairSelect = document.getElementById('flairSelect');
  el.sortSelect = document.getElementById('sortSelect');
  el.minScoreInput = document.getElementById('minScoreInput');
  el.minScoreVal = document.getElementById('minScoreVal');
  el.filterOnlyMedia = document.getElementById('filterOnlyMedia');
  el.filterOnlyOp = document.getElementById('filterOnlyOp');
  el.chipCloud = document.getElementById('subredditChipCloud');
  el.dropzone = document.getElementById('dropzone');
  el.fileInput = document.getElementById('fileInput');
  el.settingsModal = document.getElementById('settingsModal');
  el.lightboxModal = document.getElementById('lightboxModal');
  el.lightboxImg = document.getElementById('lightboxImg');

  // Stats elements
  el.statTotalPosts = document.getElementById('statTotalPosts');
  el.statTotalComments = document.getElementById('statTotalComments');
  el.statTotalSubreddits = document.getElementById('statTotalSubreddits');
  el.statTotalScore = document.getElementById('statTotalScore');
}

function bindEvents() {
  // Search
  el.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    render();
  });

  // View Switcher
  el.viewTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      el.viewTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.activeView = tab.dataset.view;
      render();
    });
  });

  // Filters & Sorting
  el.subredditSelect.addEventListener('change', (e) => {
    state.selectedSubreddit = e.target.value;
    updateSubredditChips();
    render();
  });

  el.flairSelect.addEventListener('change', (e) => {
    state.selectedFlair = e.target.value;
    render();
  });

  el.sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    render();
  });

  el.minScoreInput.addEventListener('input', (e) => {
    state.minScore = parseInt(e.target.value, 10);
    el.minScoreVal.textContent = state.minScore <= 0 ? 'Any' : '≥ ' + state.minScore;
    render();
  });

  el.filterOnlyMedia.addEventListener('change', (e) => {
    state.filterOnlyMedia = e.target.checked;
    render();
  });

  el.filterOnlyOp.addEventListener('change', (e) => {
    state.filterOnlyOp = e.target.checked;
    render();
  });

  // File Upload Drag & Drop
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
    const files = e.dataTransfer.files;
    if (files.length) processFiles(files);
  });

  // Lightbox Close
  el.lightboxModal.addEventListener('click', () => {
    el.lightboxModal.classList.remove('active');
  });

  // Settings Modal
  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    el.settingsModal.classList.add('active');
  });
  document.getElementById('closeSettingsBtn').addEventListener('click', () => {
    el.settingsModal.classList.remove('active');
  });
  el.settingsModal.addEventListener('click', (e) => {
    if (e.target === el.settingsModal) el.settingsModal.classList.remove('active');
  });

  // Theme select
  document.getElementById('themeSelect').addEventListener('change', (e) => {
    applyTheme(e.target.value);
  });

  // Density select
  document.getElementById('densitySelect').addEventListener('change', (e) => {
    applyDensity(e.target.value);
  });

  // Font select
  document.getElementById('fontSelect').addEventListener('change', (e) => {
    applyFont(e.target.value);
  });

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
}

// File Processing
function handleFileSelect(e) {
  if (e.target.files.length) processFiles(e.target.files);
}

function processFiles(files) {
  let pending = files.length;
  let newPosts = [];
  let newComments = [];

  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target.result;
      const parsed = parseRedditFile(content);
      newPosts = newPosts.concat(parsed.posts);
      newComments = newComments.concat(parsed.comments);
      pending--;
      if (pending === 0) {
        mergeDataset(newPosts, newComments);
      }
    };
    reader.readAsText(file);
  });
}

function parseRedditFile(rawText) {
  const posts = [];
  const comments = [];
  const lines = rawText.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    try {
      const obj = JSON.parse(line);
      classifyAndAdd(obj, posts, comments);
    } catch (err) {
      // If full file is JSON array
      if (i === 0 && line.startsWith('[')) {
        try {
          const arr = JSON.parse(rawText);
          if (Array.isArray(arr)) {
            arr.forEach(item => classifyAndAdd(item, posts, comments));
            break;
          }
        } catch (e2) {}
      }
    }
  }

  return { posts, comments };
}

function classifyAndAdd(obj, posts, comments) {
  if (!obj || typeof obj !== 'object') return;

  // Identification logic
  const name = obj.name || '';
  const id = obj.id || '';

  if (name.startsWith('t3_') || (obj.title && obj.num_comments !== undefined) || (obj.selftext !== undefined && !obj.parent_id)) {
    posts.push(obj);
  } else if (name.startsWith('t1_') || obj.parent_id || obj.link_id || (obj.body && !obj.title)) {
    comments.push(obj);
  } else if (obj.title) {
    posts.push(obj);
  } else {
    comments.push(obj);
  }
}

function mergeDataset(newPosts, newComments) {
  const existingPostIds = new Set(state.posts.map(p => p.id || p.name));
  const existingCommentIds = new Set(state.comments.map(c => c.id || c.name));

  newPosts.forEach(p => {
    const key = p.id || p.name;
    if (!existingPostIds.has(key)) {
      state.posts.push(p);
      existingPostIds.add(key);
    }
  });

  newComments.forEach(c => {
    const key = c.id || c.name;
    if (!existingCommentIds.has(key)) {
      state.comments.push(c);
      existingCommentIds.add(key);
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
  // Subreddits
  const subreddits = new Map();
  state.posts.forEach(p => {
    if (p.subreddit) subreddits.set(p.subreddit, (subreddits.get(p.subreddit) || 0) + 1);
  });
  state.comments.forEach(c => {
    if (c.subreddit) subreddits.set(c.subreddit, (subreddits.get(c.subreddit) || 0) + 1);
  });

  const sortedSubs = Array.from(subreddits.entries()).sort((a, b) => b[1] - a[1]);

  el.subredditSelect.innerHTML = `<option value="all">All Subreddits (${sortedSubs.length})</option>` +
    sortedSubs.map(([sub, count]) => `<option value="${escapeHtml(sub)}">r/${escapeHtml(sub)} (${count})</option>`).join('');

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
  const flairs = new Set();
  state.posts.forEach(p => {
    if (p.link_flair_text) flairs.add(p.link_flair_text);
  });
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
  if (state.activeView === 'analytics') {
    renderAnalytics();
    return;
  }

  // Filter items
  const filteredPosts = filterPosts(state.posts);
  const filteredComments = filterComments(state.comments);

  if (state.activeView === 'posts') {
    renderPostsOnly(filteredPosts);
  } else if (state.activeView === 'comments') {
    renderCommentsOnly(filteredComments);
  } else {
    // Threaded view: comments attached to posts
    renderThreadedView(filteredPosts, filteredComments);
  }
}

function filterPosts(posts) {
  return posts.filter(p => {
    if (state.selectedSubreddit !== 'all' && p.subreddit !== state.selectedSubreddit) return false;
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
  // Index all comments by link_id (e.g. t3_1x7dxg2)
  const commentsByPostId = new Map();
  comments.forEach(c => {
    let linkId = c.link_id || '';
    if (!linkId.startsWith('t3_') && linkId) linkId = 't3_' + linkId;
    if (!commentsByPostId.has(linkId)) commentsByPostId.set(linkId, []);
    commentsByPostId.get(linkId).push(c);
  });

  // Track posts that exist
  const renderedPostKeys = new Set();
  const threadCards = [];

  // 1. Render all real posts with their comment trees
  posts.forEach(post => {
    const rawId = post.id || '';
    const fullKey = post.name || ('t3_' + rawId);
    renderedPostKeys.add(fullKey);
    renderedPostKeys.add(rawId);

    const postComments = (commentsByPostId.get(fullKey) || commentsByPostId.get('t3_' + rawId) || []);
    const commentTree = buildCommentHierarchy(postComments, fullKey);

    threadCards.push(renderPostCardHtml(post, commentTree, false));
  });

  // 2. Synthesize cards for external posts referenced in comments
  commentsByPostId.forEach((pComments, linkKey) => {
    const rawLinkId = linkKey.replace('t3_', '');
    if (renderedPostKeys.has(linkKey) || renderedPostKeys.has(rawLinkId)) {
      return; // Already rendered as a native post
    }

    // Synthesize external post container using link_title / link_permalink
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

  el.appMain.innerHTML = `
    <div class="filter-summary-bar">
      <span>Showing <strong>${threadCards.length}</strong> threaded conversations (${posts.length} posts, ${comments.length} comments)</span>
      <span>${state.selectedSubreddit !== 'all' ? 'r/' + escapeHtml(state.selectedSubreddit) : 'All subreddits'}</span>
    </div>
    <div class="feed-container">${threadCards.join('')}</div>
  `;

  attachCardInteractiveEvents();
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

    // Direct reply to the post
    if (parentId === postLinkId || parentId.startsWith('t3_') || parentId === postLinkId.replace('t3_', '')) {
      roots.push(node);
    } else if (parentId.startsWith('t1_')) {
      const parentNode = commentMap.get(parentId) || commentMap.get(parentId.replace('t1_', ''));
      if (parentNode) {
        parentNode.children.push(node);
      } else {
        // Parent comment is not present in dump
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

  let mediaHtml = '';
  if (post.media_metadata) {
    mediaHtml = renderMediaMetadataHtml(post.media_metadata);
  } else if (post.url && post.url.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
    mediaHtml = `<div class="media-container"><div class="media-img-wrapper" onclick="openLightbox('${escapeHtml(post.url)}')"><img src="${escapeHtml(post.url)}" loading="lazy" alt="Post media"/></div></div>`;
  }

  const selftextHtml = post.selftext ? `<div class="card-body">${renderMarkdown(post.selftext)}</div>` : '';

  let commentsHtml = '';
  if (commentTree && commentTree.length > 0) {
    const renderedNodes = commentTree.map(node => renderCommentTreeNodeHtml(node, 0, author)).join('');
    commentsHtml = `
      <div class="threaded-comments-area">
        <div class="thread-summary-header">
          <span>💬 Threaded Comments (${countTreeNodes(commentTree)} in view)</span>
          <button class="btn btn-sm" onclick="toggleAllReplies('${post.id}')">Toggle All</button>
        </div>
        <div id="thread-${post.id}">${renderedNodes}</div>
      </div>
    `;
  } else if (!isExternal) {
    commentsHtml = `<div class="threaded-comments-area" style="color:var(--text-muted);font-size:12px;font-style:italic;">No comments in this dataset for this post.</div>`;
  }

  return `
    <div class="reddit-card" id="post-${post.id}">
      <div class="card-meta">
        <a class="subreddit-badge" href="https://www.reddit.com/r/${escapeHtml(subreddit)}" target="_blank" rel="noopener">r/${escapeHtml(subreddit)}</a>
        <span>•</span>
        <span>Posted by <a class="author-badge" href="https://www.reddit.com/user/${escapeHtml(author)}" target="_blank" rel="noopener">u/${escapeHtml(author)}</a></span>
        <span>•</span>
        <span>${dateFormatted}</span>
        ${isExternal ? '<span class="tag-badge" title="Imported from comment context">Referenced Post</span>' : ''}
        ${post.over_18 ? '<span class="nsfw-badge">NSFW</span>' : ''}
        ${flair ? `<span class="flair-badge" style="${post.link_flair_background_color ? 'background-color:' + post.link_flair_background_color + ';' : ''}">${escapeHtml(flair)}</span>` : ''}
      </div>

      <h2 class="post-title">
        <a href="${escapeHtml(permalink)}" target="_blank" rel="noopener">${escapeHtml(post.title || 'Untitled Post')}</a>
      </h2>

      ${selftextHtml}
      ${mediaHtml}

      <div class="card-actions">
        ${score !== null ? `<div class="action-item">▲ <strong>${score}</strong> score</div>` : ''}
        <div class="action-item">💬 <strong>${commentCount}</strong> comments</div>
        <a class="action-item" href="${escapeHtml(permalink)}" target="_blank" rel="noopener">↗ View on Reddit</a>
        <div class="action-item" onclick="copyLink('${escapeHtml(permalink)}')">📋 Copy Link</div>
        <div class="action-item" onclick="copyRawJson('${escapeHtml(post.id || post.name)}')">💾 Copy JSON</div>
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
  const cid = comment.id || comment.name?.replace('t1_', '') || 'cmt';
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
            ${parentNotice}
            ${comment.parent_id?.startsWith('t1_') ? `
              <button class="btn btn-sm" style="padding:1px 5px;font-size:10.5px;" onclick="jumpToComment('${comment.parent_id.replace('t1_', '')}')">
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
            <div class="action-item" onclick="copyCommentJson('${cid}')">💾 JSON</div>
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

    // GIPHY animation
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
    }
    // Image
    else if (item.e === 'Image' || item.s?.u || item.m?.startsWith('image/')) {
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

  // Auto-hyperlink bare URLs (not already part of an href)
  html = html.replace(/(^|[^"'])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');

  // Inline GIPHY markdown tags ![gif](giphy|ID)
  html = html.replace(/!\[gif\]\(giphy\|([^)]+)\)/g, (match, id) => {
    return `<div class="tag-badge" style="margin:4px 0;">[GIF: giphy|${id}]</div>`;
  });

  // Paragraphs & Newlines
  html = html.replace(/\n\n+/g, '</p><p>');
  html = html.replace(/\n/g, '<br/>');

  return `<p>${html}</p>`;
}

// Posts Only View
function renderPostsOnly(posts) {
  if (posts.length === 0) {
    el.appMain.innerHTML = renderEmptyStateHtml();
    return;
  }

  const cardsHtml = posts.map(post => renderPostCardHtml(post, null, false)).join('');
  el.appMain.innerHTML = `
    <div class="filter-summary-bar">
      <span>Showing <strong>${posts.length}</strong> posts</span>
      <span>${state.selectedSubreddit !== 'all' ? 'r/' + escapeHtml(state.selectedSubreddit) : 'All subreddits'}</span>
    </div>
    <div class="feed-container">${cardsHtml}</div>
  `;
  attachCardInteractiveEvents();
}

// Comments Only View
function renderCommentsOnly(comments) {
  if (comments.length === 0) {
    el.appMain.innerHTML = renderEmptyStateHtml();
    return;
  }

  const cardsHtml = comments.map(c => {
    const author = c.author || '[deleted]';
    const sub = c.subreddit || 'unknown';
    const permalink = c.permalink ? `https://www.reddit.com${c.permalink}` : '#';
    const dateFormatted = formatDate(c.created_utc || c.created);

    let mediaHtml = '';
    if (c.media_metadata) mediaHtml = renderMediaMetadataHtml(c.media_metadata);

    const postContext = c.link_title ? `
      <div style="font-size:12px;margin-bottom:8px;padding:6px 10px;background:var(--bg-subtle);border-radius:4px;">
        <span style="color:var(--text-muted);">Commented on:</span> 
        <a href="${c.link_permalink ? 'https://www.reddit.com' + escapeHtml(c.link_permalink) : permalink}" target="_blank" rel="noopener" style="font-weight:600;">
          ${escapeHtml(c.link_title)}
        </a>
      </div>
    ` : '';

    return `
      <div class="reddit-card" id="comment-${c.id}">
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
        </div>

        <div class="card-body">
          ${renderMarkdown(c.body || '')}
          ${mediaHtml}
        </div>

        <div class="card-actions">
          <a class="action-item" href="${escapeHtml(permalink)}" target="_blank" rel="noopener">↗ View on Reddit</a>
          <div class="action-item" onclick="copyLink('${escapeHtml(permalink)}')">📋 Copy Link</div>
          <div class="action-item" onclick="copyCommentJson('${c.id}')">💾 Copy JSON</div>
        </div>
      </div>
    `;
  }).join('');

  el.appMain.innerHTML = `
    <div class="filter-summary-bar">
      <span>Showing <strong>${comments.length}</strong> comments</span>
      <span>${state.selectedSubreddit !== 'all' ? 'r/' + escapeHtml(state.selectedSubreddit) : 'All subreddits'}</span>
    </div>
    <div class="feed-container">${cardsHtml}</div>
  `;
  attachCardInteractiveEvents();
}

// Analytics View
function renderAnalytics() {
  const subCounts = {};
  const authorCounts = {};
  let totalUpvotes = 0;
  let commentsWithMedia = 0;
  let totalDepths = 0;
  let maxDepth = 0;

  state.posts.forEach(p => {
    subCounts[p.subreddit] = (subCounts[p.subreddit] || 0) + 1;
    authorCounts[p.author] = (authorCounts[p.author] || 0) + 1;
    totalUpvotes += (p.score || 0);
  });

  state.comments.forEach(c => {
    subCounts[c.subreddit] = (subCounts[c.subreddit] || 0) + 1;
    authorCounts[c.author] = (authorCounts[c.author] || 0) + 1;
    totalUpvotes += (c.score || 0);
    if (c.media_metadata) commentsWithMedia++;
    if (c.depth !== undefined) {
      totalDepths++;
      if (c.depth > maxDepth) maxDepth = c.depth;
    }
  });

  const sortedSubs = Object.entries(subCounts).sort((a,b) => b[1] - a[1]);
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

  el.appMain.innerHTML = `
    <div class="analytics-grid">
      <div class="analytics-card" style="grid-column: 1 / -1;">
        <h3>📊 Dataset Overview</h3>
        <div style="display:flex;gap:20px;flex-wrap:wrap;">
          <div><strong>Total Records:</strong> ${state.posts.length + state.comments.length}</div>
          <div><strong>Posts:</strong> ${state.posts.length}</div>
          <div><strong>Comments:</strong> ${state.comments.length}</div>
          <div><strong>Subreddits:</strong> ${Object.keys(subCounts).length}</div>
          <div><strong>Cumulative Karma:</strong> ${totalUpvotes}</div>
          <div><strong>Comments with Media:</strong> ${commentsWithMedia}</div>
          <div><strong>Max Thread Depth:</strong> ${maxDepth} levels</div>
        </div>
      </div>

      <div class="analytics-card" style="grid-column: 1 / -1;">
        <h3>🏆 Top Active Subreddits</h3>
        <div>${subBarsHtml}</div>
      </div>
    </div>
  `;
}

function renderEmptyStateHtml() {
  if (state.posts.length === 0 && state.comments.length === 0) {
    return `
      <div style="text-align:center;padding:70px 20px;color:var(--text-muted);">
        <div style="font-size:48px;margin-bottom:14px;">📥</div>
        <h3 style="font-size:20px;color:var(--text-primary);margin-bottom:8px;">No Reddit Data Loaded</h3>
        <p style="font-size:13.5px;max-width:460px;margin:0 auto 22px auto;line-height:1.6;">
          Drop any Reddit <code>.jsonl</code>, <code>.ndjson</code>, or <code>.json</code> dump (posts, comments, or both) into the sidebar dropzone or click below to select files.
        </p>
        <button class="btn btn-primary" onclick="document.getElementById('fileInput').click()">Select Reddit JSONL Files</button>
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

function resetFilters() {
  state.searchQuery = '';
  state.selectedSubreddit = 'all';
  state.selectedFlair = 'all';
  state.minScore = -9999;
  state.filterOnlyMedia = false;
  state.filterOnlyOp = false;

  el.searchInput.value = '';
  el.subredditSelect.value = 'all';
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
  }
}

function toggleAllReplies(postId) {
  const container = document.getElementById(`thread-${postId}`);
  if (!container) return;
  const nodes = container.querySelectorAll('.comment-node');
  const anyCollapsed = Array.from(nodes).some(n => n.classList.contains('collapsed'));
  nodes.forEach(n => {
    if (anyCollapsed) n.classList.remove('collapsed');
    else n.classList.add('collapsed');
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
    alert(`Parent comment ${targetCid} is not present in this loaded dataset.`);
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

function copyRawJson(id) {
  const p = state.posts.find(item => item.id === id || item.name === id);
  if (p) {
    navigator.clipboard.writeText(JSON.stringify(p, null, 2)).then(() => {
      showToast('Post JSON copied to clipboard!');
    });
  }
}

function copyCommentJson(id) {
  const c = state.comments.find(item => item.id === id || item.name === 't1_' + id);
  if (c) {
    navigator.clipboard.writeText(JSON.stringify(c, null, 2)).then(() => {
      showToast('Comment JSON copied to clipboard!');
    });
  }
}

function attachCardInteractiveEvents() {
  // Attached via inline onclick for high performance and zero overhead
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
  }, 2500);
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
  // Sometimes Reddit timestamps are in seconds; if epoch > 1e11 it is in ms
  let ms = epoch > 10000000000 ? epoch : epoch * 1000;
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
  let num = parseInt(hex.replace('#',''), 16),
      amt = Math.round(2.55 * percent),
      R = (num >> 16) + amt,
      B = (num >> 8 & 0x00FF) + amt,
      G = (num & 0x0000FF) + amt;
  return '#' + (0x1000000 + (R<255?R<1?0:R:255)*0x10000 + (B<255?B<1?0:B:255)*0x100 + (G<255?G<1?0:G:255)).toString(16).slice(1);
}

// Run Initialization on DOM Ready
document.addEventListener('DOMContentLoaded', initApp);
