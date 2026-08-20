requireAuth();
initTopbar();

let questions = [];
let durationSeconds = 600;
let currentIndex = 0;
const answers = {}; // { questionId: selectedIndex }
let timerInterval = null;
let secondsLeft = 0;
let startedAt = null;

const introView = document.getElementById('introView');
const testView = document.getElementById('testView');
const resultView = document.getElementById('resultView');

document.getElementById('startBtn').addEventListener('click', startTest);
document.getElementById('prevBtn').addEventListener('click', () => goTo(currentIndex - 1));
document.getElementById('nextBtn').addEventListener('click', () => goTo(currentIndex + 1));
document.getElementById('submitBtn').addEventListener('click', () => submitTest(false));

async function startTest() {
  try {
    const data = await apiRequest('/aptitude/questions');
    questions = data.questions;
    durationSeconds = data.durationSeconds;
    secondsLeft = durationSeconds;
    startedAt = Date.now();

    introView.classList.add('hidden');
    testView.classList.remove('hidden');
    document.getElementById('qTotal').textContent = questions.length;

    buildQuestionNav();
    renderQuestion(0);
    timerInterval = setInterval(tick, 1000);
  } catch (err) {
    alert(err.message);
  }
}

function buildQuestionNav() {
  const nav = document.getElementById('questionNav');
  nav.innerHTML = '';
  questions.forEach((q, i) => {
    const dot = document.createElement('div');
    dot.className = 'q-dot';
    dot.id = `dot-${i}`;
    dot.textContent = i + 1;
    dot.addEventListener('click', () => goTo(i));
    nav.appendChild(dot);
  });
}

function renderQuestion(index) {
  currentIndex = index;
  const q = questions[index];
  document.getElementById('qIndex').textContent = index + 1;
  document.getElementById('questionText').textContent = q.question;

  const list = document.getElementById('optionsList');
  list.innerHTML = '';
  q.options.forEach((opt, i) => {
    const selected = answers[q.id] === i;
    const row = document.createElement('label');
    row.className = 'option' + (selected ? ' selected' : '');
    row.innerHTML = `
      <input type="radio" name="opt" ${selected ? 'checked' : ''} />
      <span>${opt}</span>
    `;
    row.addEventListener('click', () => selectAnswer(q.id, i));
    list.appendChild(row);
  });

  document.getElementById('prevBtn').style.visibility = index === 0 ? 'hidden' : 'visible';
  const isLast = index === questions.length - 1;
  document.getElementById('nextBtn').classList.toggle('hidden', isLast);
  document.getElementById('submitBtn').classList.toggle('hidden', !isLast);

  updateNavDots();
}

function selectAnswer(questionId, optionIndex) {
  answers[questionId] = optionIndex;
  renderQuestion(currentIndex);
}

function goTo(index) {
  if (index < 0 || index >= questions.length) return;
  renderQuestion(index);
}

function updateNavDots() {
  questions.forEach((q, i) => {
    const dot = document.getElementById(`dot-${i}`);
    dot.classList.toggle('answered', answers[q.id] !== undefined);
    dot.classList.toggle('active', i === currentIndex);
  });
}

function tick() {
  secondsLeft -= 1;
  const mins = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const secs = (secondsLeft % 60).toString().padStart(2, '0');
  const timerEl = document.getElementById('timer');
  timerEl.textContent = `${mins}:${secs}`;
  timerEl.classList.toggle('low', secondsLeft <= 60);

  if (secondsLeft <= 0) {
    clearInterval(timerInterval);
    submitTest(true);
  }
}

async function submitTest(autoSubmitted) {
  clearInterval(timerInterval);
  const timeTakenSeconds = Math.round((Date.now() - startedAt) / 1000);

  try {
    const result = await apiRequest('/aptitude/submit', {
      method: 'POST',
      body: { answers, timeTakenSeconds }
    });
    showResult(result, autoSubmitted);
  } catch (err) {
    alert(err.message);
  }
}

function showResult(result, autoSubmitted) {
  testView.classList.add('hidden');
  resultView.classList.remove('hidden');

  document.getElementById('resultHeading').textContent = result.passed ? 'Nicely done 🎉' : 'Keep practicing';
  document.getElementById('resultScore').textContent = `${result.correct}/${result.total}`;
  document.getElementById('resultPercent').textContent = `${result.percent}%`;

  let msg = result.passed
    ? `You cleared the aptitude round (pass mark: ${result.passPercent}%).`
    : `You need ${result.passPercent}% to clear this round. Review the concepts and try again.`;
  if (autoSubmitted) msg = `Time's up — your test was submitted automatically. ${msg}`;

  document.getElementById('resultMessage').textContent = msg;
}
