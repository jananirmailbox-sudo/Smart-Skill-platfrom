requireAuth();
initTopbar();

const MODULES = [
  { key: 'aptitude', label: 'Aptitude', icon: '🧮', badgeId: 'badgeAptitude' },
  { key: 'typing', label: 'Typing', icon: '⌨️', badgeId: 'badgeTyping' },
  { key: 'coding', label: 'Coding', icon: '💻', badgeId: 'badgeCoding' }
];

function renderPassport(modulesStatus, eligible) {
  const strip = document.getElementById('passportStrip');
  strip.innerHTML = '';

  MODULES.forEach((m, idx) => {
    const passed = Boolean(modulesStatus[m.key]);
    const isCurrent = !passed && MODULES.slice(0, idx).every((prev) => modulesStatus[prev.key]);

    const div = document.createElement('div');
    div.className = 'stamp' + (passed ? ' done' : isCurrent ? ' current' : '');
    div.innerHTML = `
      <div class="num">0${idx + 1}</div>
      <h3>${m.icon} ${m.label}</h3>
      <p>${passed ? 'Cleared' : isCurrent ? 'Up next' : 'Locked until earlier stages clear'}</p>
      <div class="status">${passed ? '✅' : ''}</div>
    `;
    strip.appendChild(div);
  });

  const certDiv = document.createElement('div');
  certDiv.className = 'stamp' + (eligible ? ' done' : '');
  certDiv.innerHTML = `
    <div class="num">04</div>
    <h3>🎓 Certificate</h3>
    <p>${eligible ? 'Ready to download' : 'Clear all 3 rounds first'}</p>
    <div class="status">${eligible ? '✅' : ''}</div>
  `;
  strip.appendChild(certDiv);
}

function renderBadge(id, result) {
  const el = document.getElementById(id);
  if (!result) {
    el.textContent = 'Not attempted';
    el.className = 'badge pending';
    return;
  }
  el.textContent = result.passed ? 'Passed' : 'Try again';
  el.className = 'badge ' + (result.passed ? 'pass' : 'fail');
}

async function load() {
  try {
    const status = await apiRequest('/certificate/status');
    const modulesStatus = {
      aptitude: status.modules.aptitude,
      typing: status.modules.typing,
      coding: status.modules.coding
    };
    renderPassport(modulesStatus, status.eligible);
    renderBadge('badgeAptitude', status.modules.aptitude);
    renderBadge('badgeTyping', status.modules.typing);
    renderBadge('badgeCoding', status.modules.coding);
  } catch (err) {
    console.error(err);
  }
}

load();
