const express = require('express');
const { readData } = require('../utils/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

function bestResult(results, userId, module) {
  const matches = results.filter((r) => r.userId === userId && r.module === module && r.passed);
  if (matches.length === 0) return null;
  // return the most recent passing attempt
  return matches.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))[0];
}

// GET /api/certificate/status -> eligibility + best passing attempt per module
router.get('/status', authRequired, (req, res) => {
  const results = readData('results');
  const aptitude = bestResult(results, req.user.id, 'aptitude');
  const typing = bestResult(results, req.user.id, 'typing');
  const coding = bestResult(results, req.user.id, 'coding');

  const eligible = Boolean(aptitude && typing && coding);

  res.json({
    eligible,
    modules: { aptitude, typing, coding },
    userName: req.user.name,
    issuedOn: eligible ? new Date().toISOString() : null
  });
});

module.exports = router;
