// Simple JSON-file based data layer.
// Not for production scale, but zero-dependency persistent storage
// that's easy to read, seed, and back up for a college/demo project.

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

function filePath(name) {
  return path.join(DATA_DIR, `${name}.json`);
}

function readData(name) {
  const p = filePath(name);
  if (!fs.existsSync(p)) return [];
  const raw = fs.readFileSync(p, 'utf-8').trim();
  if (!raw) return [];
  return JSON.parse(raw);
}

function writeData(name, data) {
  fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2));
}

// Backward-compatible role lookup: older seed data only had an `isAdmin`
// boolean. New records store `role` directly ('student' | 'admin' | 'subadmin').
function roleOf(user) {
  if (user.role) return user.role;
  return user.isAdmin ? 'admin' : 'student';
}

module.exports = { readData, writeData, roleOf };
