requireAuth();
initTopbar();

let paragraph = null;
let startedAt = null;
let timerInterval = null;
let submitted = false;

const introView = document.getElementById('introView');
const testView = document.getElementById('testView');
const resultView = document.getElementById('resultView');
const passageDisplay = document.getElementById('passageDisplay');
const input = document.getElementById('typingInput');

document.getElementById('startBtn').addEventListener('click', startTest);
document.getElementById('submitBtn').addEventListener('click', () => submitTest());

async function startTest() {
  try {
    const data = await apiRequest('/typing/paragraph');
    paragraph = data.paragraph;
    renderPassage('');

    introView.classList.add('hidden');
    testView.classList.remove('hidden');
    input.value = '';
    input.focus();
  } catch (err) {
    alert(err.message);
  }
}

function renderPassage(typed) {
  const chars = paragraph.text.split('').map((ch, i) => {
    let cls = 'pending';
    if (i < typed.length) cls = typed[i] === ch ? 'correct' : 'wrong';
    return `<span class="${cls}">${escapeHtml(ch)}</span>`;
  });
  passageDisplay.innerHTML = chars.join('');
}

function escapeHtml(ch) {
  if (ch === '<') return '&lt;';
  if (ch === '>') return '&gt;';
  if (ch === '&') return '&amp;';
  return ch;
}

input.addEventListener('input', () => {
  if (submitted) return;

  if (!startedAt) {
    startedAt = Date.now();
    timerInterval = setInterval(updateLiveStats, 500);
  }

  const typed = input.value;
  renderPassage(typed);
  updateLiveStats();

  if (typed.length >= paragraph.text.length) {
    submitTest();
  }
});

function updateLiveStats() {
  if (!startedAt) return;
  const elapsedSeconds = (Date.now() - startedAt) / 1000;
  const mins = Math.floor(elapsedSeconds / 60).toString().padStart(2, '0');
  const secs = Math.floor(elapsedSeconds % 60).toString().padStart(2, '0');
  document.getElementById('timer').textContent = `${mins}:${secs}`;

  const typed = input.value;
  const minutes = Math.max(elapsedSeconds / 60, 1 / 60);
  const wpm = Math.round((typed.length / 5) / minutes);
  document.getElementById('liveWpm').textContent = wpm;

  let correct = 0;
  const minLen = Math.min(typed.length, paragraph.text.length);
  for (let i = 0; i < minLen; i += 1) {
    if (typed[i] === paragraph.text[i]) correct += 1;
  }
  const accuracy = typed.length === 0 ? 100 : Math.round((correct / typed.length) * 100);
  document.getElementById('liveAccuracy').textContent = `${accuracy}%`;
}

async function submitTest() {
  if (submitted) return;
  submitted = true;
  clearInterval(timerInterval);

  const timeTakenSeconds = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 1;

  try {
    const result = await apiRequest('/typing/submit', {
      method: 'POST',
      body: { paragraphId: paragraph.id, typedText: input.value, timeTakenSeconds: Math.max(timeTakenSeconds, 1) }
    });
    showResult(result);
  } catch (err) {
    alert(err.message);
    submitted = false;
  }
}

function showResult(result) {
  testView.classList.add('hidden');
  resultView.classList.remove('hidden');

  document.getElementById('resultHeading').textContent = result.passed ? 'Nicely done 🎉' : 'Keep practicing';
  document.getElementById('resultWpm').textContent = result.wpm;
  document.getElementById('resultAccuracy').textContent = `${result.accuracy}%`;

  const msg = result.passed
    ? `You cleared the typing round (needs ${result.passWpm}+ WPM and ${result.passAccuracy}%+ accuracy).`
    : `You need at least ${result.passWpm} WPM and ${result.passAccuracy}% accuracy to clear this round. Try again.`;
  document.getElementById('resultMessage').textContent = msg;
}
