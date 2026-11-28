const router = require('express').Router();
const bcrypt = require('bcryptjs');
const prisma = require('../db');
const { sign, auth } = require('../middleware/auth');

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role,
  creatorStatus: u.creatorStatus, subscriptionActive: u.subscriptionActive,
  subscriptionEndsAt: u.subscriptionEndsAt
});

router.post('/signup', async (req, res) => {
  const { name, email, password, wantsToCreate } = req.body || {};
  if (!name || !email || !password || password.length < 8)
    return res.status(400).json({ error: 'Name, email and a password of 8+ characters are required.' });
  const lower = String(email).toLowerCase().trim();
  if (await prisma.user.findUnique({ where: { email: lower } }))
    return res.status(409).json({ error: 'An account with this email already exists.' });
  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: lower,
      passwordHash: await bcrypt.hash(password, 12),
      // Creator signups wait for admin approval
      role: wantsToCreate ? 'CREATOR' : 'STUDENT',
      creatorStatus: wantsToCreate ? 'PENDING' : 'NONE'
    }
  });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await prisma.user.findUnique({ where: { email: String(email || '').toLowerCase().trim() } });
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash)))
    return res.status(401).json({ error: 'Invalid email or password.' });
  res.json({ token: sign(user), user: publicUser(user) });
});

router.get('/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
