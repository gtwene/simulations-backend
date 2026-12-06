const router = require('express').Router();
const prisma = require('../db');
const { auth, requireRole } = require('../middleware/auth');

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Platform info for the UI (mode FREE/PAID) - public so the landing page can show it
router.get('/settings', async (_req, res) => {
  const s = await prisma.platformSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  res.json({ settings: s });
});

router.get('/subjects', async (_req, res) => {
  const subjects = await prisma.subject.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { simulations: { where: { status: 'PUBLISHED' } } } } }
  });
  res.json({ subjects });
});

// ── Admin only ──
router.use(auth, requireRole('ADMIN'));

router.put('/settings', async (req, res) => {
  const { mode, priceGhs, billingDays, requireInstructorApproval, defaultTestDurationMins, defaultMaxRounds, distractorElements } = req.body || {};
  if (mode && !['FREE', 'PAID'].includes(mode)) return res.status(400).json({ error: 'Invalid mode.' });
  const data = {};
  if (mode) data.mode = mode;
  if (priceGhs !== undefined) data.priceGhs = Math.max(0, Number(priceGhs) || 0);
  if (billingDays !== undefined) data.billingDays = Math.max(1, Number(billingDays) || 30);
  if (requireInstructorApproval !== undefined) data.requireInstructorApproval = Boolean(requireInstructorApproval);
  if (defaultTestDurationMins !== undefined) {
    data.defaultTestDurationMins = Math.max(1, Math.min(240, Number(defaultTestDurationMins) || 30));
  }
  if (defaultMaxRounds !== undefined) {
    data.defaultMaxRounds = Math.max(1, Math.min(20, Number(defaultMaxRounds) || 5));
  }
  if (Array.isArray(distractorElements)) {
    data.distractorElements = distractorElements;
  }
  const s = await prisma.platformSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  res.json({ settings: s });
});

router.post('/subjects', async (req, res) => {
  const { name, description } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Subject name is required.' });
  try {
    const subject = await prisma.subject.create({ data: { name: name.trim(), slug: slugify(name), description } });
    res.status(201).json({ subject });
  } catch {
    res.status(409).json({ error: 'Subject already exists.' });
  }
});

router.delete('/subjects/:id', async (req, res, next) => {
  try {
    const count = await prisma.simulation.count({ where: { subjectId: req.params.id } });
    if (count) return res.status(409).json({ error: 'Subject still has simulations.' });
    await prisma.subject.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Subject not found.' });
    next(err);
  }
});

router.get('/creators', async (_req, res) => {
  const creators = await prisma.user.findMany({
    where: { role: 'CREATOR' },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, name: true, email: true, creatorStatus: true, canManageTestTimer: true,
      createdAt: true, _count: { select: { simulations: true } }
    }
  });
  res.json({ creators });
});

router.put('/creators/:id', async (req, res) => {
  const { status, canManageTestTimer } = req.body || {};
  const data = {};
  if (status !== undefined) {
    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) return res.status(400).json({ error: 'Invalid status.' });
    data.creatorStatus = status;
  }
  if (canManageTestTimer !== undefined) {
    data.canManageTestTimer = Boolean(canManageTestTimer);
  }
  const user = await prisma.user.update({ where: { id: req.params.id }, data });
  res.json({ user: { id: user.id, creatorStatus: user.creatorStatus, canManageTestTimer: user.canManageTestTimer } });
});

// Manually grant/revoke a student's paid access (until online payments are wired in)
router.put('/users/:id/subscription', async (req, res) => {
  const { active, days } = req.body || {};
  const s = await prisma.platformSettings.findUnique({ where: { id: 1 } });
  const ends = active ? new Date(Date.now() + (Number(days) || s?.billingDays || 30) * 86400000) : null;
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { subscriptionActive: !!active, subscriptionEndsAt: ends }
  });
  res.json({ user: { id: user.id, subscriptionActive: user.subscriptionActive, subscriptionEndsAt: user.subscriptionEndsAt } });
});

router.get('/users', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const users = await prisma.user.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] } : {},
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: { id: true, name: true, email: true, role: true, subscriptionActive: true, subscriptionEndsAt: true, createdAt: true }
  });
  res.json({ users });
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own admin account.' });
    }
    const existing = await prisma.user.findUnique({ where: { id: targetId } });
    if (!existing) return res.status(404).json({ error: 'User not found.' });

    await prisma.$transaction([
      prisma.run.updateMany({ where: { recipientId: targetId }, data: { recipientId: null } }),
      prisma.run.deleteMany({ where: { userId: targetId } }),
      prisma.simulation.updateMany({ where: { creatorId: targetId }, data: { creatorId: req.user.id } }),
      prisma.user.delete({ where: { id: targetId } })
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/graded-tests', async (_req, res) => {
  const runs = await prisma.run.findMany({
    where: { status: { in: ['SUBMITTED', 'GRADED'] } },
    orderBy: { submittedAt: 'desc' },
    take: 150,
    include: {
      user: { select: { id: true, name: true, email: true } },
      simulation: { select: { id: true, title: true } }
    }
  });
  const gradedTests = runs.filter(
    (r) =>
      r.state?.mode === 'GRADED_TEST' ||
      Boolean(r.state?.testResult) ||
      String(r.feedback || '').startsWith('Graded Test:')
  );
  res.json({ runs: gradedTests });
});

module.exports = router;
