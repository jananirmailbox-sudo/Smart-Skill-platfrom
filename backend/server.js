const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const { readData, writeData } = require('./utils/db');

const authRoutes = require('./routes/auth');
const aptitudeRoutes = require('./routes/aptitude');
const typingRoutes = require('./routes/typing');
const codingRoutes = require('./routes/coding');
const certificateRoutes = require('./routes/certificate');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(bodyParser.json());

// Serve the plain HTML/CSS/JS frontend directly from Express
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use('/api/auth', authRoutes);
app.use('/api/aptitude', aptitudeRoutes);
app.use('/api/typing', typingRoutes);
app.use('/api/coding', codingRoutes);
app.use('/api/certificate', certificateRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Seed a default admin account on first run so /admin.html is reachable
// without manually editing the users.json file.
async function seedAdmin() {
  const users = readData('users');
  const hasAdmin = users.some((u) => u.role === 'admin' || u.isAdmin);
  if (hasAdmin) return;

  const hashedPassword = await bcrypt.hash('Admin@123', 10);
  users.push({
    id: uuidv4(),
    name: 'Administrator',
    email: 'admin@placement.com',
    password: hashedPassword,
    role: 'admin',
    createdAt: new Date().toISOString()
  });
  writeData('users', users);
  console.log('Seeded default admin account -> email: admin@placement.com / password: Admin@123');
  console.log('Please log in and change this password/account for real use.');
}

seedAdmin().then(() => {
  app.listen(PORT, () => {
    console.log(`Smart Skills Platform backend running on http://localhost:${PORT}`);
  });
});
