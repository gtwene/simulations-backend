const jwt = require('jsonwebtoken');
const prisma = require('../db');

const sign = (user, { rememberMe = false } = {}) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: rememberMe ? '30d' : '1d'
  });

// Every visitor must sign in, so all protected routes use `auth`.
async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Please sign in to continue.' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) return res.status(401).json({ error: 'Account not found.' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed.' });

// Creators must be approved by the Admin before they can publish.
const requireApprovedCreator = (req, res, next) => {
  if (req.user.role === 'ADMIN') return next();
  if (req.user.role === 'CREATOR' && req.user.creatorStatus === 'APPROVED') return next();
  res.status(403).json({ error: 'Your creator account is awaiting admin approval.' });
};

// When the platform is PAID, students need an active subscription (except free sims).
async function hasAccess(user, simulation) {
  if (user.role !== 'STUDENT') return true;
  const settings = await prisma.platformSettings.findUnique({ where: { id: 1 } });
  if (!settings || settings.mode === 'FREE' || simulation.isFree) return true;
  if (!user.subscriptionActive) return false;
  return !user.subscriptionEndsAt || user.subscriptionEndsAt > new Date();
}

module.exports = { sign, auth, requireRole, requireApprovedCreator, hasAccess };
