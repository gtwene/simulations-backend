const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const crypto = require('crypto');
const prisma = require('../db');
const { auth, requireApprovedCreator, hasAccess } = require('../middleware/auth');
const { sanitizeForStudent, findTarget } = require('../utils/content');
const { checkNumeric } = require('../utils/verify');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
const ALLOWED = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.ppt', '.pptx', '.png', '.jpg', '.jpeg', '.txt'];
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase())
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.includes(path.extname(file.originalname).toLowerCase()) ? cb(null, true) : cb(new Error('File type not allowed'))
});

const canManage = (user, sim) => user.role === 'ADMIN' || sim.creatorId === user.id;

// ── Browse (any signed-in user) ──
router.get('/', auth, async (req, res) => {
  const where = { status: 'PUBLISHED' };
  if (req.query.subject) where.subject = { slug: String(req.query.subject) };
  const sims = await prisma.simulation.findMany({
    where, orderBy: { createdAt: 'desc' },
    select: {
      id: true, title: true, description: true, isFree: true, createdAt: true,
      subject: { select: { name: true, slug: true } }, creator: { select: { name: true } }
    }
  });
  res.json({ simulations: sims });
});

router.get('/mine', auth, requireApprovedCreator, async (req, res) => {
  const where = req.user.role === 'ADMIN' ? {} : { creatorId: req.user.id };
  const sims = await prisma.simulation.findMany({
    where, orderBy: { updatedAt: 'desc' },
    include: { subject: true, _count: { select: { runs: true } } }
  });
  res.json({ simulations: sims });
});

// ── Create / edit (approved creators) ──
router.post('/', auth, requireApprovedCreator, async (req, res) => {
  const { title, description, subjectId, content, isFree, status } = req.body || {};
  if (!title || !subjectId) return res.status(400).json({ error: 'Title and subject are required.' });
  const sim = await prisma.simulation.create({
    data: {
      title, description, subjectId, creatorId: req.user.id,
      content: content || { intro: '', questions: [] },
      isFree: !!isFree, status: status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT'
    }
  });
  res.status(201).json({ simulation: sim });
});

router.put('/:id', auth, requireApprovedCreator, async (req, res) => {
  const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
  if (!sim || !canManage(req.user, sim)) return res.status(404).json({ error: 'Simulation not found.' });
  const { title, description, subjectId, content, isFree, status } = req.body || {};
  const updated = await prisma.simulation.update({
    where: { id: sim.id },
    data: { title, description, subjectId, content, isFree, status }
  });
  res.json({ simulation: updated });
});

router.delete('/:id', auth, requireApprovedCreator, async (req, res) => {
  const sim = await prisma.simulation.findUnique({ where: { id: req.params.id }, include: { documents: true } });
  if (!sim || !canManage(req.user, sim)) return res.status(404).json({ error: 'Simulation not found.' });
  sim.documents.forEach((d) => fs.unlink(path.join(UPLOAD_DIR, d.storedName), () => {}));
  await prisma.simulation.delete({ where: { id: sim.id } });
  res.json({ ok: true });
});

// ── Documents (upload) ──
router.post('/:id/documents', auth, requireApprovedCreator, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
    if (!sim || !canManage(req.user, sim) || !req.file) return res.status(404).json({ error: 'Not found.' });
    const doc = await prisma.simulationDocument.create({
      data: {
        simulationId: sim.id, filename: req.file.originalname, storedName: req.file.filename,
        mimeType: req.file.mimetype, size: req.file.size
      }
    });
    res.status(201).json({ document: doc });
  });
});

router.get('/documents/:docId/download', auth, async (req, res) => {
  const doc = await prisma.simulationDocument.findUnique({ where: { id: req.params.docId }, include: { simulation: true } });
  if (!doc) return res.status(404).json({ error: 'Not found.' });
  if (!canManage(req.user, doc.simulation) && !(await hasAccess(req.user, doc.simulation)))
    return res.status(402).json({ error: 'Subscription required.' });
  res.download(path.join(UPLOAD_DIR, doc.storedName), doc.filename);
});

router.delete('/documents/:docId', auth, requireApprovedCreator, async (req, res) => {
  const doc = await prisma.simulationDocument.findUnique({ where: { id: req.params.docId }, include: { simulation: true } });
  if (!doc || !canManage(req.user, doc.simulation)) return res.status(404).json({ error: 'Not found.' });
  fs.unlink(path.join(UPLOAD_DIR, doc.storedName), () => {});
  await prisma.simulationDocument.delete({ where: { id: doc.id } });
  res.json({ ok: true });
});

// ── Play ──
router.get('/:id', auth, async (req, res) => {
  const sim = await prisma.simulation.findUnique({
    where: { id: req.params.id },
    include: { subject: true, creator: { select: { name: true } }, documents: true }
  });
  if (!sim || (sim.status !== 'PUBLISHED' && !canManage(req.user, sim))) return res.status(404).json({ error: 'Simulation not found.' });
  if (!(await hasAccess(req.user, sim)))
    return res.status(402).json({ error: 'This platform is in paid mode. Subscribe to play this simulation.', code: 'PAYMENT_REQUIRED' });

  const run = await prisma.run.findUnique({ where: { simulationId_userId: { simulationId: sim.id, userId: req.user.id } } });
  const reveal = canManage(req.user, sim) || run?.status === 'SUBMITTED' || run?.status === 'GRADED';
  res.json({ simulation: { ...sim, content: sanitizeForStudent(sim.content, reveal) }, run, solutionsUnlocked: reveal });
});

// Server-side verification: returns only correct/incorrect
router.post('/:id/verify', auth, async (req, res) => {
  const { questionId, subId, targetId, value } = req.body || {};
  const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
  if (!sim || !(await hasAccess(req.user, sim))) return res.status(403).json({ error: 'Not allowed.' });
  const { s, t } = findTarget(sim.content, questionId, subId, targetId);
  if (!t) return res.status(404).json({ error: 'Target not found.' });
  const isCorrect = checkNumeric(value, t.expectedValue, s.decimalPlaces ?? 2, {
    altValues: t.altValues, tolerance: s.tolerance
  });

  const run = await prisma.run.upsert({
    where: { simulationId_userId: { simulationId: sim.id, userId: req.user.id } },
    update: {}, create: { simulationId: sim.id, userId: req.user.id }
  });
  if (run.status === 'DRAFT') {
    const key = `${questionId}::${subId}::${targetId}`;
    await prisma.run.update({
      where: { id: run.id },
      data: {
        answers: { ...(run.answers || {}), [key]: value },
        verified: { ...(run.verified || {}), [key]: { isCorrect } }
      }
    });
  }
  res.json({ isCorrect });
});

// Autosave progress (answers, essays, game state)
router.put('/:id/progress', auth, async (req, res) => {
  const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
  if (!sim || !(await hasAccess(req.user, sim))) return res.status(403).json({ error: 'Not allowed.' });
  const { answers, state } = req.body || {};
  const run = await prisma.run.upsert({
    where: { simulationId_userId: { simulationId: sim.id, userId: req.user.id } },
    update: {}, create: { simulationId: sim.id, userId: req.user.id }
  });
  if (run.status !== 'DRAFT') return res.status(409).json({ error: 'Already submitted.' });
  const updated = await prisma.run.update({
    where: { id: run.id },
    data: { answers: { ...(run.answers || {}), ...(answers || {}) }, state: state ?? run.state }
  });
  res.json({ run: updated });
});

// Submit with Student ID (required)
router.post('/:id/submit', auth, async (req, res) => {
  const { studentName, studentId } = req.body || {};
  if (!studentId || !String(studentId).trim()) return res.status(400).json({ error: 'Enter your Student ID.' });
  const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
  if (!sim || !(await hasAccess(req.user, sim))) return res.status(403).json({ error: 'Not allowed.' });
  const run = await prisma.run.upsert({
    where: { simulationId_userId: { simulationId: sim.id, userId: req.user.id } },
    update: {}, create: { simulationId: sim.id, userId: req.user.id }
  });
  if (run.status !== 'DRAFT') return res.status(409).json({ error: 'Already submitted.' });
  const updated = await prisma.run.update({
    where: { id: run.id },
    data: {
      studentName: (studentName || req.user.name).trim(), studentId: String(studentId).trim(),
      status: 'SUBMITTED', submittedAt: new Date()
    }
  });
  res.json({ run: updated });
});

// ── Creator: submissions with Student IDs, and grading ──
router.get('/:id/runs', auth, requireApprovedCreator, async (req, res) => {
  const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
  if (!sim || !canManage(req.user, sim)) return res.status(404).json({ error: 'Not found.' });
  const runs = await prisma.run.findMany({
    where: { simulationId: sim.id, status: { in: ['SUBMITTED', 'GRADED'] } },
    orderBy: { submittedAt: 'desc' },
    include: { user: { select: { email: true } } }
  });
  // Auto-computed score for calculation targets to help the lecturer
  const allQuestions = [...(sim.content?.questions || []), ...(sim.content?.auditLab?.questions || [])];
  const targets = allQuestions.flatMap((q) =>
    (q.subQuestions || []).filter((s) => s.type === 'CALCULATION').flatMap((s) => (s.targets || []).map((t) => `${q.id}::${s.id}::${t.id}`)));
  res.json({
    runs: runs.map((r) => ({
      ...r,
      autoCorrect: targets.filter((k) => r.verified?.[k]?.isCorrect).length,
      autoTotal: targets.length
    }))
  });
});

router.put('/runs/:runId/grade', auth, requireApprovedCreator, async (req, res) => {
  const run = await prisma.run.findUnique({ where: { id: req.params.runId }, include: { simulation: true } });
  if (!run || !canManage(req.user, run.simulation)) return res.status(404).json({ error: 'Not found.' });
  const score = Math.max(0, Math.min(100, Number(req.body.score)));
  if (Number.isNaN(score)) return res.status(400).json({ error: 'Score must be 0-100.' });
  const updated = await prisma.run.update({
    where: { id: run.id }, data: { score, feedback: req.body.feedback || null, status: 'GRADED' }
  });
  res.json({ run: updated });
});

module.exports = router;
