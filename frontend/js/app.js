/**
 * InterviewMate AI — Shared Utilities (Desktop Version)
 */
const API_BASE = '/api';

// ── Auth ──────────────────────────────────────
const Auth = {
  getToken: () => localStorage.getItem('im_token'),
  getUser:  () => { const u = localStorage.getItem('im_user'); return u ? JSON.parse(u) : null; },
  setSession: (token, user) => { localStorage.setItem('im_token', token); localStorage.setItem('im_user', JSON.stringify(user)); },
  clearSession: () => { localStorage.removeItem('im_token'); localStorage.removeItem('im_user'); },
  isLoggedIn: () => !!localStorage.getItem('im_token'),
  requireAuth: () => { if (!Auth.isLoggedIn()) { window.location.href = '/login.html'; return false; } return true; }
};

// ── API Client ────────────────────────────────
const API = {
  async request(endpoint, options = {}) {
    const token = Auth.getToken();
    const config = {
      headers: { 'Content-Type': 'application/json', ...(token && { 'Authorization': `Bearer ${token}` }), ...options.headers },
      ...options
    };
    if (config.body && typeof config.body === 'object') config.body = JSON.stringify(config.body);
    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || `HTTP ${response.status}`);
    return data;
  },
  post: (endpoint, body) => API.request(endpoint, { method: 'POST', body }),
  get:  (endpoint)       => API.request(endpoint, { method: 'GET' }),
};

// ── Toast ─────────────────────────────────────
let toastContainer = null;
function getToastContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}
function showToast(message, type = 'info', duration = 3500) {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const container = getToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('exit'); setTimeout(() => toast.remove(), 300); }, duration);
}

// ── Loading ───────────────────────────────────
let loadingOverlay = null;
function showLoading(text = 'Processing...') {
  if (!loadingOverlay) {
    loadingOverlay = document.createElement('div');
    loadingOverlay.className = 'loading-overlay';
    loadingOverlay.innerHTML = `
      <div class="loading-spinner"></div>
      <div class="loading-text">
        <div id="loading-text-main" style="font-weight:600;font-size:1rem">${text}</div>
        <div style="font-size:0.8rem;color:var(--text-muted);margin-top:4px">✨ Powered by Gemini AI</div>
      </div>`;
    document.body.appendChild(loadingOverlay);
  } else {
    const el = document.getElementById('loading-text-main');
    if (el) el.textContent = text;
    loadingOverlay.style.display = 'flex';
  }
}
function hideLoading() { if (loadingOverlay) loadingOverlay.style.display = 'none'; }

// ── Sidebar ───────────────────────────────────
function renderSidebar(activePage) {
  const sidebar = document.getElementById('app-sidebar');
  if (!sidebar) return;
  const user = Auth.getUser();
  sidebar.innerHTML = `
    <div class="sidebar-section">
      <div class="sidebar-section-label">Main Menu</div>
      <a href="/" class="sidebar-item ${activePage==='home'?'active':''}" data-page="home">
        <span class="s-icon">🏠</span> Home
      </a>
      <a href="/resume.html" class="sidebar-item ${activePage==='resume'?'active':''}" data-page="resume">
        <span class="s-icon">📄</span> Resume Builder
        <span class="s-badge">AI</span>
      </a>
      <a href="/portfolio.html" class="sidebar-item ${activePage==='portfolio'?'active':''}" data-page="portfolio">
        <span class="s-icon">🌐</span> Portfolio Generator
        <span class="s-badge">AI</span>
      </a>
    </div>
    <div class="sidebar-section">
      <div class="sidebar-section-label">Career Tools</div>

      <a href="/welcome.html" class="sidebar-item ${activePage==='interview'?'active':''}" data-page="interview">
        <span class="s-icon">🎤</span> Interview Practice
      </a>
    </div>
    <div class="sidebar-divider"></div>
    <div class="sidebar-section">
      <div class="sidebar-section-label">Account</div>
      ${user
        ? `<div class="sidebar-item" onclick="logout()" style="cursor:pointer">
             <span class="s-icon">🚪</span> Sign Out
           </div>`
        : `<a href="/login.html" class="sidebar-item">
             <span class="s-icon">🔑</span> Sign In / Sign Up
           </a>`}
    </div>
    ${user ? `
    <div class="sidebar-user">
      <div class="sidebar-avatar">👤</div>
      <div class="sidebar-user-info">
        <div class="sidebar-user-name">${user.name}</div>
        <div class="sidebar-user-email">${user.email}</div>
      </div>
    </div>` : ''}`;
}

// ── Top Nav Auth Button ───────────────────────
function updateAuthHeader() {
  const btn = document.getElementById('auth-header-btn');
  if (!btn) return;
  const user = Auth.getUser();
  if (user) {
    btn.textContent = `👤 ${user.name.split(' ')[0]}`;
    btn.onclick = () => { if (confirm('Sign out?')) logout(); };
    btn.className = 'btn btn-ghost btn-sm';
  } else {
    btn.textContent = 'Sign In';
    btn.onclick = () => { window.location.href = '/login.html'; };
    btn.className = 'btn btn-primary btn-sm';
  }
}

function logout() {
  Auth.clearSession();
  window.location.href = '/';
}

// ── Mobile Hamburger ──────────────────────────
function toggleMobileSidebar() {
  const sidebar = document.getElementById('app-sidebar');
  if (sidebar) sidebar.classList.toggle('mobile-open');
}

// ── Scroll Animations ─────────────────────────
function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1 });
  document.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));
}

// ── Skill Tags Utilities ──────────────────────
function parseSkills(input) {
  if (Array.isArray(input)) return input;
  return input.split(/[,\n]+/).map(s => s.trim()).filter(Boolean);
}

// ── ATS Ring Animation ────────────────────────
function animateATSRing(score, ringEl, numEl) {
  const circumference = 2 * Math.PI * 48;
  const fill = (ringEl || document).querySelector('.ats-ring-fill');
  if (fill) {
    fill.style.strokeDasharray = circumference;
    fill.style.strokeDashoffset = circumference;
    setTimeout(() => {
      fill.style.strokeDashoffset = circumference - (circumference * score / 100);
    }, 200);
  }
  const numEls = numEl ? [numEl] : document.querySelectorAll('.ats-score-number');
  numEls.forEach(el => {
    let c = 0; const step = score / 60;
    const interval = setInterval(() => {
      c = Math.min(c + step, score);
      el.textContent = Math.round(c);
      if (c >= score) clearInterval(interval);
    }, 25);
  });
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  initScrollAnimations();
  updateAuthHeader();
  renderSidebar(document.body.dataset.page || 'home');
});
