/* ========================================
   BOOKMARK KEEPER — app.js
   ======================================== */

// ── Storage ──────────────────────────────
const STORAGE_KEY = 'bookmarkKeeper_v1';

function loadBookmarks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch { return []; }
}

function saveBookmarks(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

let bookmarks = loadBookmarks();
let searchQuery = '';

// ── Validation ────────────────────────────
function normalizeURL(str) {
  if (!str) return str;
  // Auto-prepend https:// if protocol is missing
  if (!str.match(/^https?:\/\//i)) {
    return 'https://' + str;
  }
  return str;
}

function isValidURL(str) {
  try {
    const url = new URL(str);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch { return false; }
}

// ── Save Bookmark ─────────────────────────
function saveBookmark() {
  const category = document.getElementById('category').value;
  const urlInput = document.getElementById('url');
  const titleInput = document.getElementById('title');
  const urlError = document.getElementById('url-error');

  const rawUrl = urlInput.value.trim();
  const url = normalizeURL(rawUrl);
  const title = titleInput.value.trim();

  // Reset errors
  urlInput.classList.remove('invalid');
  urlError.classList.remove('visible');

  // Validate URL
  if (!rawUrl || !isValidURL(url)) {
    urlInput.classList.add('invalid');
    urlError.classList.add('visible');
    urlInput.focus();
    return;
  }

  // Update input to show normalized URL
  urlInput.value = url;

  // Validate title
  if (!title) {
    titleInput.focus();
    titleInput.style.borderColor = 'var(--error)';
    setTimeout(() => titleInput.style.borderColor = '', 1200);
    return;
  }

  const bookmark = {
    id: Date.now().toString(),
    category,
    url,
    title,
    createdAt: new Date().toISOString()
  };

  bookmarks.push(bookmark);
  saveBookmarks(bookmarks);
  renderBookmarks();

  // Clear form
  urlInput.value = '';
  titleInput.value = '';
  urlInput.classList.remove('invalid');

  showToast('Bookmark saved ✦');
  launchFireworks();
}

// ── Search ────────────────────────────────
function filterBookmarks() {
  const input = document.getElementById('search');
  const clearBtn = document.getElementById('search-clear');
  searchQuery = input.value.trim().toLowerCase();
  clearBtn.classList.toggle('visible', searchQuery.length > 0);
  renderBookmarks();
}

function clearSearch() {
  const input = document.getElementById('search');
  input.value = '';
  searchQuery = '';
  document.getElementById('search-clear').classList.remove('visible');
  input.focus();
  renderBookmarks();
}

function highlightMatch(text, query) {
  if (!query) return escapeHTML(text);
  const escaped = escapeHTML(text);
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return escaped.replace(new RegExp(`(${escapedQuery})`, 'gi'), '<span class="highlight">$1</span>');
}

// ── Render Bookmarks ──────────────────────
const CATEGORIES = [
  { key: 'work',      label: 'Work',      icon: '💼' },
  { key: 'home',      label: 'Home',      icon: '🏠' },
  { key: 'freestyle', label: 'Freestyle', icon: '🎨' },
];

function getFaviconURL(url) {
  try {
    const origin = new URL(url).origin;
    return `https://www.google.com/s2/favicons?sz=32&domain=${origin}`;
  } catch { return null; }
}

function renderBookmarks() {
  const container = document.getElementById('bookmarks-list');

  const filtered = searchQuery
    ? bookmarks.filter(b => b.title.toLowerCase().includes(searchQuery))
    : bookmarks;

  const grouped = {};
  CATEGORIES.forEach(c => { grouped[c.key] = []; });
  filtered.forEach(b => {
    if (grouped[b.category] !== undefined) grouped[b.category].push(b);
  });

  if (bookmarks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <div>No bookmarks yet — save your first one above</div>
      </div>`;
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <div>No bookmarks match "<strong>${escapeHTML(searchQuery)}</strong>"</div>
      </div>`;
    return;
  }

  container.innerHTML = '';

  CATEGORIES.forEach(cat => {
    const items = grouped[cat.key];
    if (!items.length) return;

    const group = document.createElement('div');
    group.className = `category-group ${cat.key}`;

    const header = document.createElement('div');
    header.className = 'category-header';
    header.innerHTML = `
      <div class="category-dot"></div>
      <span class="category-label">${cat.icon} ${cat.label}</span>
      <span class="category-count">${items.length} link${items.length !== 1 ? 's' : ''}</span>
    `;
    group.appendChild(header);

    items.forEach(b => {
      const card = document.createElement('div');
      card.className = 'bookmark-card';
      card.dataset.id = b.id;

      const faviconURL = getFaviconURL(b.url);
      const faviconHTML = faviconURL
        ? `<img src="${faviconURL}" alt="" onerror="this.parentElement.textContent='🔗'">`
        : '🔗';

      card.innerHTML = `
        <div class="bookmark-favicon">${faviconHTML}</div>
        <div class="bookmark-info">
          <div class="bookmark-title">${highlightMatch(b.title, searchQuery)}</div>
          <div class="bookmark-url">${escapeHTML(b.url)}</div>
        </div>
        <div class="bookmark-actions">
          <button class="btn-open" onclick="openBookmark('${escapeAttr(b.url)}')">↗ Open</button>
          <button class="btn-edit" onclick="openEditModal('${b.id}')">✏ Edit</button>
          <button class="btn-delete" onclick="deleteBookmark('${b.id}')">✕</button>
        </div>
      `;
      group.appendChild(card);
    });

    container.appendChild(group);
  });
}

function openBookmark(url) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

function deleteBookmark(id) {
  const card = document.querySelector(`.bookmark-card[data-id="${id}"]`);
  if (card) {
    card.style.transition = 'opacity 0.2s, transform 0.2s';
    card.style.opacity = '0';
    card.style.transform = 'translateX(-12px)';
    setTimeout(() => {
      bookmarks = bookmarks.filter(b => b.id !== id);
      saveBookmarks(bookmarks);
      renderBookmarks();
    }, 200);
  }
}

// ── Edit Modal ────────────────────────────
let editingId = null;

function openEditModal(id) {
  const b = bookmarks.find(b => b.id === id);
  if (!b) return;
  editingId = id;

  document.getElementById('edit-category').value = b.category;
  document.getElementById('edit-url').value = b.url;
  document.getElementById('edit-title').value = b.title;
  document.getElementById('edit-url-error').classList.remove('visible');
  document.getElementById('edit-url').classList.remove('invalid');

  document.getElementById('edit-modal').classList.add('open');
  setTimeout(() => document.getElementById('edit-title').focus(), 80);
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.remove('open');
  editingId = null;
}

function handleOverlayClick(e) {
  if (e.target === document.getElementById('edit-modal')) closeEditModal();
}

function applyEdit() {
  if (!editingId) return;

  const category = document.getElementById('edit-category').value;
  const rawUrl   = document.getElementById('edit-url').value.trim();
  const urlVal   = normalizeURL(rawUrl);
  const titleVal = document.getElementById('edit-title').value.trim();
  const urlInput = document.getElementById('edit-url');
  const urlError = document.getElementById('edit-url-error');

  urlInput.classList.remove('invalid');
  urlError.classList.remove('visible');

  if (!rawUrl || !isValidURL(urlVal)) {
    urlInput.classList.add('invalid');
    urlError.classList.add('visible');
    urlInput.focus();
    return;
  }

  // Show normalized URL back in field
  urlInput.value = urlVal;

  if (!titleVal) {
    const ti = document.getElementById('edit-title');
    ti.style.borderColor = 'var(--error)';
    setTimeout(() => ti.style.borderColor = '', 1200);
    ti.focus();
    return;
  }

  bookmarks = bookmarks.map(b =>
    b.id === editingId ? { ...b, category, url: urlVal, title: titleVal } : b
  );
  saveBookmarks(bookmarks);
  closeEditModal();
  renderBookmarks();
  showToast('Bookmark updated ✦');
}

function escapeHTML(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function escapeAttr(str) {
  return str.replace(/'/g, "\\'");
}

// ── Toast ─────────────────────────────────
let toastTimer;
function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  clearTimeout(toastTimer);
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// ── Fireworks ─────────────────────────────
const canvas = document.getElementById('fireworks');
const ctx = canvas.getContext('2d');
let particles = [];
let animId = null;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const FW_COLORS = [
  '#d4a843','#f0c060','#60a0e0','#60c080','#c060d0',
  '#e06060','#60d0d0','#f08040','#a0e060','#e0a0e0'
];

function randomBetween(a, b) { return a + Math.random() * (b - a); }

function launchFireworks() {
  const count = 5;
  for (let i = 0; i < count; i++) {
    setTimeout(() => spawnBurst(), i * 220);
  }
}

function spawnBurst() {
  const x = randomBetween(canvas.width * 0.1, canvas.width * 0.9);
  const y = randomBetween(canvas.height * 0.1, canvas.height * 0.6);
  const color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
  const particleCount = Math.floor(randomBetween(50, 80));

  for (let i = 0; i < particleCount; i++) {
    const angle = (Math.PI * 2 * i) / particleCount + randomBetween(-0.2, 0.2);
    const speed = randomBetween(2, 7);
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      size: randomBetween(2, 4),
      color,
      decay: randomBetween(0.012, 0.022),
      gravity: 0.08,
    });
  }

  if (!animId) animLoop();
}

function animLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles = particles.filter(p => p.alpha > 0.01);

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= 0.98;
    p.alpha -= p.decay;

    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.shadowBlur = 6;
    ctx.shadowColor = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  if (particles.length > 0) {
    animId = requestAnimationFrame(animLoop);
  } else {
    animId = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

// ── Keyboard Shortcuts ────────────────────
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') saveBookmark();
  if (e.key === 'Escape') closeEditModal();
});

// ── URL Input: clear error on change ──────
document.getElementById('url').addEventListener('input', () => {
  document.getElementById('url').classList.remove('invalid');
  document.getElementById('url-error').classList.remove('visible');
});

// ── Init ──────────────────────────────────
renderBookmarks();

// Fire a gentle burst on load if there are saved bookmarks
if (bookmarks.length > 0) {
  setTimeout(() => {
    const count = 2;
    for (let i = 0; i < count; i++) setTimeout(() => spawnBurst(), i * 300);
  }, 600);
}