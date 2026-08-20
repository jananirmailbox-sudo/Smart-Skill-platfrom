// Shared fetch helper + session storage for the Smart Skills Platform.
// Kept dependency-free on purpose so it can run straight from a <script> tag.

const API_BASE = '/api';

const Session = {
  getToken() { return localStorage.getItem('pps_token'); },
  getUser() {
    const raw = localStorage.getItem('pps_user');
    return raw ? JSON.parse(raw) : null;
  },
  save(token, user) {
    localStorage.setItem('pps_token', token);
    localStorage.setItem('pps_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('pps_token');
    localStorage.removeItem('pps_user');
  },
  isLoggedIn() { return Boolean(this.getToken()); }
};

async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = Session.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (res.status === 401 || res.status === 403) {
    // token missing/expired/invalid -> force re-login
    if (path !== '/auth/login' && path !== '/auth/register') {
      Session.clear();
      window.location.href = '/index.html';
      return null;
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }
  return data;
}

// Call at the top of any page that requires login.
function requireAuth() {
  if (!Session.isLoggedIn()) {
    window.location.href = '/index.html';
  }
}

// Call at the top of admin.html. Admins and Sub-Admins both get in.
function requireAdmin() {
  requireAuth();
  const user = Session.getUser();
  if (!user || (user.role !== 'admin' && user.role !== 'subadmin')) {
    window.location.href = '/dashboard.html';
  }
}

function isAdminRole(user) {
  return Boolean(user && (user.role === 'admin' || user.role === 'subadmin'));
}

function logout() {
  Session.clear();
  window.location.href = '/index.html';
}

// Populates the shared top navigation with the logged-in user's name
// and wires up the logout button. Expects #navUserName and #logoutBtn.
function initTopbar() {
  const user = Session.getUser();
  const nameEl = document.getElementById('navUserName');
  if (nameEl && user) {
    const roleTag = user.role === 'admin' ? ' (Admin)' : user.role === 'subadmin' ? ' (Sub-Admin)' : '';
    nameEl.textContent = user.name + roleTag;
  }
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);
  const adminLink = document.getElementById('navAdminLink');
  if (adminLink && !isAdminRole(user)) adminLink.classList.add('hidden');
}
