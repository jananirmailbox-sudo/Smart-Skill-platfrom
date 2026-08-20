const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData } = require('../utils/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

const TEST_DURATION_SECONDS = 10 * 60; // 10 minute test
const PASS_PERCENT = 60;

// GET /api/aptitude/questions  (question + options only, no answers leaked)
router.get('/questions', authRequired, (req, res) => {
  const questions = readData('aptitudeQuestions');
  const sanitized = questions.map(({ id, question, options }) => ({ id, question, options }));
  res.json({ questions: sanitized, durationSeconds: TEST_DURATION_SECONDS });
});

// POST /api/aptitude/submit  { answers: { [questionId]: selectedIndex }, timeTakenSeconds }
router.post('/submit', authRequired, (req, res) => {
  const { answers = {}, timeTakenSeconds = 0 } = req.body;
  const questions = readData('aptitudeQuestions');

  let correct = 0;
  questions.forEach((q) => {
    if (answers[q.id] === q.answer) correct += 1;
  });

  const total = questions.length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  const passed = percent >= PASS_PERCENT;

  const results = readData('results');
  const record = {
    id: uuidv4(),
    userId: req.user.id,
    userName: req.user.name,
    module: 'aptitude',
    score: correct,
    total,
    percent,
    passed,
    timeTakenSeconds,
    submittedAt: new Date().toISOString()
  };
  results.push(record);
  writeData('results', results);

  res.json({ correct, total, percent, passed, passPercent: PASS_PERCENT });
});

module.exports = router;
