requireAdmin();
initTopbar();

// ---------- Top-level tabs ----------
document.querySelectorAll('.tabs')[0].querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tabs')[0].querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
    document.getElementById(tab.dataset.tab).classList.remove('hidden');

    if (tab.dataset.tab === 'viewUsers') loadUsers();
    if (tab.dataset.tab === 'viewResults') loadResults();
  });
});

// ---------- Sub-tabs for Add Questions ----------
document.querySelectorAll('[data-subtab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('[data-subtab]').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.sub-panel').forEach((p) => p.classList.add('hidden'));
    document.getElementById(tab.dataset.subtab).classList.remove('hidden');
  });
});

// ---------- Add Aptitude Question ----------
document.getElementById('addAptitudeBtn').addEventListener('click', async () => {
  const errorBox = document.getElementById('aptitudeError');
  errorBox.classList.remove('show');

  const question = document.getElementById('aptQuestion').value.trim();
  const options = ['aptOpt0', 'aptOpt1', 'aptOpt2', 'aptOpt3'].map((id) => document.getElementById(id).value.trim());
  const answer = parseInt(document.getElementById('aptAnswer').value, 10);

  if (!question || options.some((o) => !o)) {
    errorBox.textContent = 'Please fill in the question and all four options.';
    errorBox.classList.add('show');
    return;
  }

  try {
    await apiRequest('/admin/questions/aptitude', { method: 'POST', body: { question, options, answer } });
    document.getElementById('aptQuestion').value = '';
    ['aptOpt0', 'aptOpt1', 'aptOpt2', 'aptOpt3'].forEach((id) => (document.getElementById(id).value = ''));
    alert('Aptitude question added.');
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.classList.add('show');
  }
});

// ---------- Add Typing Paragraph ----------
document.getElementById('addTypingBtn').addEventListener('click', async () => {
  const errorBox = document.getElementById('typingError');
  errorBox.classList.remove('show');
  const text = document.getElementById('typingText').value.trim();

  try {
    await apiRequest('/admin/questions/typing', { method: 'POST', body: { text } });
    document.getElementById('typingText').value = '';
    alert('Typing paragraph added.');
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.classList.add('show');
  }
});

// ---------- Add Coding Problem ----------
document.getElementById('addCodingBtn').addEventListener('click', async () => {
  const errorBox = document.getElementById('codingError');
  errorBox.classList.remove('show');

  const title = document.getElementById('codeTitle').value.trim();
  const description = document.getElementById('codeDescription').value.trim();
  const functionName = document.getElementById('codeFnName').value.trim();
  const starterCode = document.getElementById('codeStarter').value;
  let testCases;

  try {
    testCases = JSON.parse(document.getElementById('codeTestCases').value);
  } catch (e) {
    errorBox.textContent = 'Test cases must be valid JSON, e.g. [{"input": [5], "expected": 25}]';
    errorBox.classList.add('show');
    return;
  }

  try {
    await apiRequest('/admin/questions/coding', {
      method: 'POST',
      body: { title, description, functionName, starterCode, testCases }
    });
    ['codeTitle', 'codeDescription', 'codeFnName', 'codeStarter', 'codeTestCases'].forEach(
      (id) => (document.getElementById(id).value = '')
    );
    alert('Coding problem added.');
  } catch (err) {
    errorBox.textContent = err.message;
    errorBox.classList.add('show');
  }
});

// ---------- Users table ----------
const ROLE_LABELS = { admin: 'Admin', subadmin: 'Sub-Admin', student: 'Student' };
const currentUser = Session.getUser(); // only the main admin can promote/demote

async function loadUsers() {
  const body = document.getElementById('usersTableBody');
  body.innerHTML = '<tr><td colspan="5">Loading…</td></tr>';
  try {
    const data = await apiRequest('/admin/users');
    body.innerHTML = '';
    data.users.forEach((u) => {
      const tr = document.createElement('tr');
      const roleBadgeClass = u.role === 'student' ? 'pending' : 'pass';

      let actionCell = '—';
      if (currentUser.role === 'admin' && u.role !== 'admin') {
        if (u.role === 'student') {
          actionCell = `<button class="btn btn-outline" data-promote="${u.id}">Make Sub-Admin</button>`;
        } else if (u.role === 'subadmin') {
          actionCell = `<button class="btn btn-outline" data-demote="${u.id}">Revoke Sub-Admin</button>`;
        }
      }

      tr.innerHTML = `
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td><span class="badge ${roleBadgeClass}">${ROLE_LABELS[u.role] || u.role}</span></td>
        <td>${new Date(u.createdAt).toLocaleDateString()}</td>
        <td>${actionCell}</td>
      `;
      body.appendChild(tr);
    });

    body.querySelectorAll('[data-promote]').forEach((btn) => {
      btn.addEventListener('click', () => changeRole(btn.dataset.promote, 'promote'));
    });
    body.querySelectorAll('[data-demote]').forEach((btn) => {
      btn.addEventListener('click', () => changeRole(btn.dataset.demote, 'demote'));
    });
  } catch (err) {
    body.innerHTML = `<tr><td colspan="5">${err.message}</td></tr>`;
  }
}

async function changeRole(userId, action) {
  try {
    await apiRequest(`/admin/users/${userId}/${action}`, { method: 'POST' });
    loadUsers();
  } catch (err) {
    alert(err.message);
  }
}

// ---------- Results table ----------
async function loadResults() {
  const body = document.getElementById('resultsTableBody');
  body.innerHTML = '<tr><td colspan="5">Loading…</td></tr>';
  try {
    const data = await apiRequest('/admin/results');
    body.innerHTML = '';
    if (data.results.length === 0) {
      body.innerHTML = '<tr><td colspan="5">No results yet.</td></tr>';
      return;
    }
    data.results.forEach((r) => {
      const scoreText =
        r.module === 'typing' ? `${r.wpm} WPM / ${r.accuracy}%` : `${r.module === 'coding' ? r.passedCount : r.score}/${r.total} (${r.percent}%)`;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${r.userName}</td>
        <td style="text-transform:capitalize;">${r.module}</td>
        <td>${scoreText}</td>
        <td><span class="badge ${r.passed ? 'pass' : 'fail'}">${r.passed ? 'Passed' : 'Failed'}</span></td>
        <td>${new Date(r.submittedAt).toLocaleString()}</td>
      `;
      body.appendChild(tr);
    });
  } catch (err) {
    body.innerHTML = `<tr><td colspan="5">${err.message}</td></tr>`;
  }
}
