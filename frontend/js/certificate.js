requireAuth();
initTopbar();

async function load() {
  try {
    const status = await apiRequest('/certificate/status');

    if (!status.eligible) {
      document.getElementById('lockedView').classList.remove('hidden');
      renderLockedStatus(status.modules);
      return;
    }

    document.getElementById('unlockedView').classList.remove('hidden');
    document.getElementById('certName').textContent = status.userName;
    const date = new Date(status.issuedOn);
    document.getElementById('certDate').textContent = `Issued on ${date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`;
  } catch (err) {
    console.error(err);
  }
}

function renderLockedStatus(modules) {
  const grid = document.getElementById('lockedStatusGrid');
  const items = [
    { key: 'aptitude', label: 'Aptitude Test', icon: '🧮', link: 'aptitude-test.html' },
    { key: 'typing', label: 'Typing Test', icon: '⌨️', link: 'typing-test.html' },
    { key: 'coding', label: 'Coding Test', icon: '💻', link: 'coding-test.html' }
  ];
  grid.innerHTML = '';
  items.forEach((item) => {
    const passed = Boolean(modules[item.key]);
    const card = document.createElement('div');
    card.className = 'module-card';
    card.innerHTML = `
      <div class="icon">${item.icon}</div>
      <h3>${item.label}</h3>
      <span class="badge ${passed ? 'pass' : 'pending'}">${passed ? 'Cleared' : 'Not cleared'}</span>
      ${!passed ? `<a href="${item.link}"><button class="btn btn-outline btn-block">Take Test</button></a>` : ''}
    `;
    grid.appendChild(card);
  });
}

load();
