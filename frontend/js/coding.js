requireAuth();
initTopbar();

let questions = [];
let currentQuestion = null;

const introView = document.getElementById('introView');
const pickerView = document.getElementById('pickerView');
const testView = document.getElementById('testView');
const resultView = document.getElementById('resultView');

document.getElementById('startBtn').addEventListener('click', showPicker);
document.getElementById('backBtn').addEventListener('click', showPicker);
document.getElementById('runBtn').addEventListener('click', runAndSubmit);
document.getElementById('tryAnotherBtn').addEventListener('click', showPicker);

async function showPicker() {
  try {
    if (questions.length === 0) {
      const data = await apiRequest('/coding/questions');
      questions = data.questions;
    }
    renderPicker();
    introView.classList.add('hidden');
    testView.classList.add('hidden');
    resultView.classList.add('hidden');
    pickerView.classList.remove('hidden');
  } catch (err) {
    alert(err.message);
  }
}

function renderPicker() {
  const grid = document.getElementById('questionPicker');
  grid.innerHTML = '';
  questions.forEach((q) => {
    const card = document.createElement('div');
    card.className = 'module-card';
    card.innerHTML = `
      <div class="icon">🧩</div>
      <h3>${q.title}</h3>
      <p>${q.description}</p>
      <button class="btn btn-primary btn-block">Solve This</button>
    `;
    card.querySelector('button').addEventListener('click', () => openQuestion(q));
    grid.appendChild(card);
  });
}

function openQuestion(q) {
  currentQuestion = q;
  document.getElementById('qTitle').textContent = q.title;
  document.getElementById('qDescription').textContent = q.description;
  document.getElementById('codeEditor').value = q.starterCode;
  document.getElementById('testResults').innerHTML = '<div class="empty-state">Run your code to see results here.</div>';

  pickerView.classList.add('hidden');
  testView.classList.remove('hidden');
}

async function runAndSubmit() {
  const code = document.getElementById('codeEditor').value;
  const runBtn = document.getElementById('runBtn');
  runBtn.disabled = true;
  runBtn.textContent = 'Running…';

  try {
    const result = await apiRequest('/coding/submit', {
      method: 'POST',
      body: { questionId: currentQuestion.id, code }
    });

    if (result.error) {
      document.getElementById('testResults').innerHTML = `<div class="test-case fail">${result.error}</div>`;
      return;
    }

    renderTestResults(result.results);
    showResult(result);
  } catch (err) {
    alert(err.message);
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = 'Run Tests & Submit';
  }
}

function renderTestResults(results) {
  const box = document.getElementById('testResults');
  box.innerHTML = '';
  results.forEach((r) => {
    const row = document.createElement('div');
    row.className = 'test-case ' + (r.pass ? 'pass' : 'fail');
    row.innerHTML = `<span>Test case ${r.case}</span><span>${r.pass ? 'PASS ✅' : (r.error ? 'ERROR' : 'FAIL ❌')}</span>`;
    box.appendChild(row);
  });
}

function showResult(result) {
  testView.classList.add('hidden');
  resultView.classList.remove('hidden');

  document.getElementById('resultHeading').textContent = result.passed ? 'Nicely done 🎉' : 'Keep practicing';
  document.getElementById('resultScore').textContent = `${result.passedCount}/${result.total}`;
  document.getElementById('resultPercent').textContent = `${result.percent}%`;

  const msg = result.passed
    ? `You cleared the coding round (pass mark: ${result.passPercent}%).`
    : `You need ${result.passPercent}% of test cases to pass. Review your logic and try again.`;
  document.getElementById('resultMessage').textContent = msg;
}
