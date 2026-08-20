const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData } = require('../utils/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

const PASS_WPM = 20;
const PASS_ACCURACY = 85;

// GET /api/typing/paragraph -> a random paragraph to type
router.get('/paragraph', authRequired, (req, res) => {
  const paragraphs = readData('typingParagraphs');
  const chosen = paragraphs[Math.floor(Math.random() * paragraphs.length)];
  res.json({ paragraph: chosen });
});

// POST /api/typing/submit  { paragraphId, typedText, timeTakenSeconds }
router.post('/submit', authRequired, (req, res) => {
  const { paragraphId, typedText = '', timeTakenSeconds = 1 } = req.body;
  const paragraphs = readData('typingParagraphs');
  const paragraph = paragraphs.find((p) => p.id === paragraphId);

  if (!paragraph) {
    return res.status(404).json({ error: 'Paragraph not found.' });
  }

  const original = paragraph.text;

  // Accuracy: compare character by character up to the shorter length
  const minLen = Math.min(original.length, typedText.length);
  let correctChars = 0;
  for (let i = 0; i < minLen; i += 1) {
    if (original[i] === typedText[i]) correctChars += 1;
  }
  const accuracy = original.length === 0 ? 0 : Math.round((correctChars / original.length) * 100);

  // WPM: standard 5 chars = 1 word
  const minutes = Math.max(timeTakenSeconds / 60, 1 / 60);
  const wordsTyped = typedText.length / 5;
  const wpm = Math.round(wordsTyped / minutes);

  const passed = wpm >= PASS_WPM && accuracy >= PASS_ACCURACY;

  const results = readData('results');
  const record = {
    id: uuidv4(),
    userId: req.user.id,
    userName: req.user.name,
    module: 'typing',
    wpm,
    accuracy,
    passed,
    timeTakenSeconds,
    submittedAt: new Date().toISOString()
  };
  results.push(record);
  writeData('results', results);

  res.json({ wpm, accuracy, passed, passWpm: PASS_WPM, passAccuracy: PASS_ACCURACY });
});

module.exports = router;
