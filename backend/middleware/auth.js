const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'smart-skills-secret-change-me';

// Roles: 'student' | 'admin' | 'subadmin'
// Admin and Sub-Admin have identical permissions in the admin panel -
// "subadmin" is just a separate label/role that only the main Admin
// can grant, so it's easy to see who was promoted vs. the original admin.

function authRequired(req, res, next) {
  const header = req.headers['authorization'];
  const token = header && header.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided.' });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = decoded; // { id, name, email, role }
    next();
  });
}

// Allows both 'admin' and 'subadmin' - used for the admin panel routes.
function adminRequired(req, res, next) {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'subadmin')) {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

// Allows only the main 'admin' role - used for promoting/demoting users,
// so a sub-admin can't create more sub-admins.
function mainAdminRequired(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only the main admin can do this.' });
  }
  next();
}

module.exports = { authRequired, adminRequired, mainAdminRequired, JWT_SECRET };
