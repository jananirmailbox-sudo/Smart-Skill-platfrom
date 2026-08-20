const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData, roleOf } = require('../utils/db');
const { authRequired, adminRequired, mainAdminRequired } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired, adminRequired);

// GET /api/admin/users
router.get('/users', (req, res) => {
  const users = readData('users').map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: roleOf(u),
    createdAt: u.createdAt
  }));
  res.json({ users });
});

// POST /api/admin/users/:userId/promote  -> makes a student a Sub-Admin.
// Only the main Admin can do this (a Sub-Admin cannot create more Sub-Admins).
router.post('/users/:userId/promote', mainAdminRequired, (req, res) => {
  const users = readData('users');
  const target = users.find((u) => u.id === req.params.userId);
  if (!target) return res.status(404).json({ error: 'User not found.' });

  const currentRole = roleOf(target);
  if (currentRole === 'admin') {
    return res.status(400).json({ error: 'This user is already the main admin.' });
  }
  if (currentRole === 'subadmin') {
    return res.status(400).json({ error: 'This user is already a sub-admin.' });
  }

  target.role = 'subadmin';
  delete target.isAdmin; // legacy field, role is now the source of truth
  writeData('users', users);
  res.json({ message: 'User promoted to Sub-Admin.', userId: target.id, role: target.role });
});

// POST /api/admin/users/:userId/demote  -> reverts a Sub-Admin back to Student.
router.post('/users/:userId/demote', mainAdminRequired, (req, res) => {
  const users = readData('users');
  const target = users.find((u) => u.id === req.params.userId);
  if (!target) return res.status(404).json({ error: 'User not found.' });

  if (roleOf(target) !== 'subadmin') {
    return res.status(400).json({ error: 'This user is not a sub-admin.' });
  }

  target.role = 'student';
  writeData('users', users);
  res.json({ message: 'Sub-Admin reverted to Student.', userId: target.id, role: target.role });
});

// GET /api/admin/results
router.get('/results', (req, res) => {
  const results = readData('results').sort(
    (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)
  );
  res.json({ results });
});

// POST /api/admin/questions/aptitude  { question, options: [4], answer: index }
router.post('/questions/aptitude', (req, res) => {
  const { question, options, answer } = req.body;
  if (!question || !Array.isArray(options) || options.length < 2 || typeof answer !== 'number') {
    return res.status(400).json({ error: 'question, options[], and answer (index) are required.' });
  }
  const questions = readData('aptitudeQuestions');
  const newQ = { id: `apt-${uuidv4()}`, question, options, answer };
  questions.push(newQ);
  writeData('aptitudeQuestions', questions);
  res.status(201).json({ message: 'Aptitude question added.', question: newQ });
});

// POST /api/admin/questions/typing  { text }
router.post('/questions/typing', (req, res) => {
  const { text } = req.body;
  if (!text || text.trim().length < 20) {
    return res.status(400).json({ error: 'A paragraph of at least 20 characters is required.' });
  }
  const paragraphs = readData('typingParagraphs');
  const newP = { id: `typ-${uuidv4()}`, text };
  paragraphs.push(newP);
  writeData('typingParagraphs', paragraphs);
  res.status(201).json({ message: 'Typing paragraph added.', paragraph: newP });
});

// POST /api/admin/questions/coding  { title, description, functionName, starterCode, testCases }
router.post('/questions/coding', (req, res) => {
  const { title, description, functionName, starterCode, testCases } = req.body;
  if (!title || !description || !functionName || !Array.isArray(testCases) || testCases.length === 0) {
    return res.status(400).json({
      error: 'title, description, functionName, and at least one testCase are required.'
    });
  }
  const questions = readData('codingQuestions');
  const newQ = {
    id: `code-${uuidv4()}`,
    title,
    description,
    functionName,
    starterCode: starterCode || `function ${functionName}() {\n  // your code here\n\n}`,
    testCases
  };
  questions.push(newQ);
  writeData('codingQuestions', questions);
  res.status(201).json({ message: 'Coding question added.', question: newQ });
});

module.exports = router;
