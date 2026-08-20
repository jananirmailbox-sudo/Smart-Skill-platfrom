const express = require('express');
const vm = require('vm');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData } = require('../utils/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

const PASS_PERCENT = 60;

// GET /api/coding/questions -> descriptions + starter code (test cases hidden)
router.get('/questions', authRequired, (req, res) => {
  const questions = readData('codingQuestions');
  const sanitized = questions.map(({ id, title, description, starterCode }) => ({
    id,
    title,
    description,
    starterCode
  }));
  res.json({ questions: sanitized });
});

/**
 * Runs a candidate's function against a question's test cases inside a
 * sandboxed VM context with a short timeout.
 *
 * NOTE: this uses Node's `vm` module for isolation, which is sufficient for
 * a local, single-user student project. It is NOT a hardened sandbox for
 * running untrusted code from the public internet - do not expose this
 * endpoint on a multi-tenant production server without a real
 * containerized code-execution service.
 */
function runUserCode(userCode, functionName, testCases) {
  const context = {};
  vm.createContext(context);

  try {
    vm.runInContext(userCode, context, { timeout: 1000 });
  } catch (err) {
    return { error: `Code failed to run: ${err.message}`, results: [] };
  }

  const fn = context[functionName];
  if (typeof fn !== 'function') {
    return { error: `Function "${functionName}" was not found in your code.`, results: [] };
  }

  const results = testCases.map((tc, idx) => {
    try {
      const output = vm.runInContext(
        `${functionName}(...${JSON.stringify(tc.input)})`,
        context,
        { timeout: 1000 }
      );
      const pass = JSON.stringify(output) === JSON.stringify(tc.expected);
      return { case: idx + 1, pass, output };
    } catch (err) {
      return { case: idx + 1, pass: false, error: err.message };
    }
  });

  return { results };
}

// POST /api/coding/submit  { questionId, code }
router.post('/submit', authRequired, (req, res) => {
  const { questionId, code = '' } = req.body;
  const questions = readData('codingQuestions');
  const question = questions.find((q) => q.id === questionId);

  if (!question) {
    return res.status(404).json({ error: 'Question not found.' });
  }
  if (!code.trim()) {
    return res.status(400).json({ error: 'No code submitted.' });
  }

  const { error, results } = runUserCode(code, question.functionName, question.testCases);
  if (error) {
    return res.status(200).json({ error, results: [], passed: false });
  }

  const passedCount = results.filter((r) => r.pass).length;
  const total = results.length;
  const percent = total === 0 ? 0 : Math.round((passedCount / total) * 100);
  const passed = percent >= PASS_PERCENT;

  const allResults = readData('results');
  const record = {
    id: uuidv4(),
    userId: req.user.id,
    userName: req.user.name,
    module: 'coding',
    questionId,
    passedCount,
    total,
    percent,
    passed,
    submittedAt: new Date().toISOString()
  };
  allResults.push(record);
  writeData('results', allResults);

  res.json({ results, passedCount, total, percent, passed, passPercent: PASS_PERCENT });
});

module.exports = router;
