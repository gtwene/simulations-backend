const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const crypto = require('crypto');
const prisma = require('../db');
const { auth, requireApprovedCreator, hasAccess } = require('../middleware/auth');
const { sanitizeForStudent, findTarget } = require('../utils/content');
const { checkNumeric } = require('../utils/verify');
const { extractDocumentContent } = require('../utils/docExtractor');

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

const getTargetKeys = (content) => {
  const allQuestions = [...(content?.questions || []), ...(content?.auditLab?.questions || [])];
  return allQuestions.flatMap((q) =>
    (q.subQuestions || [])
      .filter((s) => s.type === 'CALCULATION')
      .flatMap((s) => (s.targets || []).map((t) => `${q.id}::${s.id}::${t.id}`))
  );
};

const attachAutoScore = (run, targets) => ({
  ...run,
  autoCorrect: targets.filter((k) => run.verified?.[k]?.isCorrect).length,
  autoTotal: targets.length
});

const getOrCreateDraftRun = async (simulationId, userId) => {
  const existing = await prisma.run.findFirst({
    where: { simulationId, userId, status: 'DRAFT' },
    orderBy: { createdAt: 'desc' }
  });
  if (existing) return existing;
  return prisma.run.create({
    data: { simulationId, userId, status: 'DRAFT' }
  });
};

// ── Browse (any signed-in user) ──
router.get('/', auth, async (req, res, next) => {
  try {
    const where = { status: 'PUBLISHED' };
    if (req.query.subject) where.subject = { slug: String(req.query.subject) };
    const sims = await prisma.simulation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, title: true, description: true, isFree: true, createdAt: true,
        subject: { select: { name: true, slug: true } },
        creator: { select: { id: true, name: true, email: true } }
      }
    });
    res.json({ simulations: sims });
  } catch (err) {
    next(err);
  }
});

// List instructors & colleagues that a student can submit to (emails hidden for privacy)
router.get('/recipients', auth, async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const instructors = await prisma.user.findMany({
      where: {
        role: { in: ['CREATOR', 'ADMIN'] },
        ...(q ? { name: { contains: q, mode: 'insensitive' } } : {})
      },
      orderBy: { name: 'asc' },
      take: 200,
      select: { id: true, name: true, role: true }
    });
    const colleagues = await prisma.user.findMany({
      where: {
        id: { not: req.user.id },
        role: 'STUDENT',
        ...(q ? { name: { contains: q, mode: 'insensitive' } } : {})
      },
      orderBy: { name: 'asc' },
      take: 200,
      select: { id: true, name: true, role: true }
    });
    res.json({ instructors, colleagues });
  } catch (err) {
    next(err);
  }
});

async function resolveRecipientsList({ recipientId, recipientIds, recipientEmail, fallbackCreator }) {
  const ids = Array.from(
    new Set(
      [
        ...(Array.isArray(recipientIds) ? recipientIds : []),
        ...(recipientId ? [recipientId] : []),
      ]
        .map((x) => String(x || '').trim())
        .filter(Boolean)
    )
  );

  const list = [];
  if (ids.length > 0) {
    const users = await prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, email: true }
    });
    const byId = new Map(users.map((u) => [u.id, u]));
    for (const id of ids) {
      const u = byId.get(id);
      if (u) list.push({ id: u.id, name: u.name, email: u.email });
    }
  }

  if (recipientEmail && String(recipientEmail).trim()) {
    const cleanEmail = String(recipientEmail).toLowerCase().trim();
    const u = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true, name: true, email: true }
    });
    if (u) {
      if (!list.some((x) => x.id === u.id)) list.push({ id: u.id, name: u.name, email: u.email });
    } else {
      list.push({ id: null, name: cleanEmail, email: cleanEmail });
    }
  }

  if (list.length === 0 && fallbackCreator) {
    list.push({ id: fallbackCreator.id, name: fallbackCreator.name, email: fallbackCreator.email });
  }
  return list;
}

// Logged-in user's full submission history + submissions sent to them (as lecturer or colleague)
router.get('/my-history', auth, async (req, res, next) => {
  try {
    const submitted = await prisma.run.findMany({
      where: { userId: req.user.id, status: { in: ['SUBMITTED', 'GRADED'] } },
      orderBy: { submittedAt: 'desc' },
      include: {
        simulation: { select: { id: true, title: true, content: true, subject: { select: { name: true } } } },
        recipient: { select: { id: true, name: true, email: true, role: true } }
      }
    });

    const received = await prisma.run.findMany({
      where: { recipientId: req.user.id, status: { in: ['SUBMITTED', 'GRADED'] } },
      orderBy: { submittedAt: 'desc' },
      include: {
        simulation: { select: { id: true, title: true, content: true, subject: { select: { name: true } } } },
        user: { select: { id: true, name: true, email: true } }
      }
    });

    const mapRun = (r) => {
      const targets = getTargetKeys(r.simulation?.content);
      const { content: _omit, ...simMeta } = r.simulation || {};
      return {
        ...attachAutoScore(r, targets),
        simulation: simMeta
      };
    };

    res.json({
      submitted: submitted.map(mapRun),
      received: received.map(mapRun)
    });
  } catch (err) {
    next(err);
  }
});

router.get('/mine', auth, requireApprovedCreator, async (req, res, next) => {
  try {
    const where = req.user.role === 'ADMIN' ? {} : { creatorId: req.user.id };
    const sims = await prisma.simulation.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        subject: true,
        _count: { select: { runs: { where: { status: { in: ['SUBMITTED', 'GRADED'] } } } } }
      }
    });
    res.json({ simulations: sims });
  } catch (err) {
    next(err);
  }
});

// ── Create / edit (approved creators) ──
router.post('/', auth, requireApprovedCreator, async (req, res, next) => {
  try {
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
  } catch (err) {
    next(err);
  }
});

router.put('/:id', auth, requireApprovedCreator, async (req, res, next) => {
  try {
    const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
    if (!sim || !canManage(req.user, sim)) return res.status(404).json({ error: 'Simulation not found.' });
    const { title, description, subjectId, content, isFree, status } = req.body || {};
    const updated = await prisma.simulation.update({
      where: { id: sim.id },
      data: { title, description, subjectId, content, isFree, status }
    });
    res.json({ simulation: updated });
  } catch (err) {
    next(err);
  }
});

// Clear all submissions from the logged-in user's "Submitted to Me" inbox (preserves student history)
router.delete('/received', auth, async (req, res, next) => {
  try {
    await prisma.run.updateMany({
      where: { recipientId: req.user.id },
      data: { recipientId: null }
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Clear a single submission from the logged-in user's "Submitted to Me" inbox
router.delete('/received/:runId', auth, async (req, res, next) => {
  try {
    const run = await prisma.run.findUnique({ where: { id: req.params.runId } });
    if (!run || run.recipientId !== req.user.id) {
      return res.status(404).json({ error: 'Received submission not found.' });
    }
    await prisma.run.update({
      where: { id: run.id },
      data: { recipientId: null }
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', auth, requireApprovedCreator, async (req, res, next) => {
  try {
    const sim = await prisma.simulation.findUnique({ where: { id: req.params.id }, include: { documents: true } });
    if (!sim || !canManage(req.user, sim)) return res.status(404).json({ error: 'Simulation not found.' });
    sim.documents.forEach((d) => fs.unlink(path.join(UPLOAD_DIR, d.storedName), () => {}));
    await prisma.simulation.delete({ where: { id: sim.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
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

router.get('/documents/:docId/download', auth, async (req, res, next) => {
  try {
    const doc = await prisma.simulationDocument.findUnique({ where: { id: req.params.docId }, include: { simulation: true } });
    if (!doc) return res.status(404).json({ error: 'Not found.' });
    if (!canManage(req.user, doc.simulation) && !(await hasAccess(req.user, doc.simulation)))
      return res.status(402).json({ error: 'Subscription required.' });
    res.download(path.join(UPLOAD_DIR, doc.storedName), doc.filename);
  } catch (err) {
    next(err);
  }
});

router.delete('/documents/:docId', auth, requireApprovedCreator, async (req, res, next) => {
  try {
    const doc = await prisma.simulationDocument.findUnique({ where: { id: req.params.docId }, include: { simulation: true } });
    if (!doc || !canManage(req.user, doc.simulation)) return res.status(404).json({ error: 'Not found.' });
    fs.unlink(path.join(UPLOAD_DIR, doc.storedName), () => {});
    await prisma.simulationDocument.delete({ where: { id: doc.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ── Play ──
router.get('/:id', auth, async (req, res, next) => {
  try {
    const sim = await prisma.simulation.findUnique({
      where: { id: req.params.id },
      include: {
        subject: true,
        creator: { select: { id: true, name: true, email: true } },
        documents: true
      }
    });
    if (!sim || (sim.status !== 'PUBLISHED' && !canManage(req.user, sim))) {
      return res.status(404).json({ error: 'Simulation not found.' });
    }
    if (!(await hasAccess(req.user, sim))) {
      return res.status(402).json({ error: 'This platform is in paid mode. Subscribe to play this simulation.', code: 'PAYMENT_REQUIRED' });
    }

    const draftRun = await prisma.run.findFirst({
      where: { simulationId: sim.id, userId: req.user.id, status: 'DRAFT' },
      orderBy: { createdAt: 'desc' }
    });

    const historyRows = await prisma.run.findMany({
      where: { simulationId: sim.id, userId: req.user.id, status: { in: ['SUBMITTED', 'GRADED'] } },
      orderBy: { submittedAt: 'desc' },
      include: { recipient: { select: { id: true, name: true, email: true, role: true } } }
    });

    const targets = getTargetKeys(sim.content);
    const history = historyRows.map((r) => attachAutoScore(r, targets));
    const reveal = canManage(req.user, sim);

    const settings = await prisma.platformSettings.findUnique({ where: { id: 1 } });
    const durationMins = sim.testDurationMins || settings?.defaultTestDurationMins || 30;
    const latestTestRun = historyRows.find((r) => r.state?.mode === 'GRADED_TEST') || null;
    const testLocked = Boolean(latestTestRun && latestTestRun.testLocked && !latestTestRun.allowRetake);
    const canRegulateTimer =
      req.user.role === 'ADMIN' ||
      (req.user.role === 'CREATOR' && req.user.canManageTestTimer && sim.creatorId === req.user.id);

    res.json({
      simulation: { ...sim, content: sanitizeForStudent(sim.content, reveal) },
      run: draftRun,
      history,
      solutionsUnlocked: reveal,
      maxGameRounds: settings?.defaultMaxRounds || 5,
      distractorElements: Array.isArray(settings?.distractorElements) ? settings.distractorElements : [],
      testConfig: {
        durationMins,
        canRegulateTimer,
        locked: testLocked,
        latestTestRun: latestTestRun
          ? {
              id: latestTestRun.id,
              score: latestTestRun.score,
              feedback: latestTestRun.feedback,
              submittedAt: latestTestRun.submittedAt,
              testResult: latestTestRun.state?.testResult || null
            }
          : null
      }
    });
  } catch (err) {
    next(err);
  }
});

// Server-side verification: returns only correct/incorrect
router.post('/:id/verify', auth, async (req, res, next) => {
  try {
    const { questionId, subId, targetId, value, selected } = req.body || {};
    const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
    if (!sim || !(await hasAccess(req.user, sim))) return res.status(403).json({ error: 'Not allowed.' });
    const { s, t } = findTarget(sim.content, questionId, subId, targetId);

    if (s && s.type === 'MULTI_SELECT' && Array.isArray(s.correctOptions)) {
      const picked = Array.from(new Set((Array.isArray(selected) ? selected : Array.isArray(value) ? value : []).map(String)));
      const correctSet = new Set(s.correctOptions.map(String));
      const correctCount = picked.filter((x) => correctSet.has(x)).length;
      const wrongCount = picked.filter((x) => !correctSet.has(x)).length;
      const isCorrect = correctCount === correctSet.size && wrongCount === 0;

      const run = await getOrCreateDraftRun(sim.id, req.user.id);
      const key = `select::${questionId}::${subId}`;
      const result = { isCorrect, correctCount, totalCorrect: correctSet.size, wrongCount };
      await prisma.run.update({
        where: { id: run.id },
        data: {
          answers: { ...(run.answers || {}), [key]: picked },
          verified: { ...(run.verified || {}), [key]: result }
        }
      });
      return res.json(result);
    }

    if (!t) return res.status(404).json({ error: 'Target not found.' });
    const isCorrect = checkNumeric(value, t.expectedValue, s.decimalPlaces ?? 2, {
      altValues: t.altValues, tolerance: s.tolerance
    });

    const run = await getOrCreateDraftRun(sim.id, req.user.id);
    const key = `${questionId}::${subId}::${targetId}`;
    await prisma.run.update({
      where: { id: run.id },
      data: {
        answers: { ...(run.answers || {}), [key]: value },
        verified: { ...(run.verified || {}), [key]: { isCorrect } }
      }
    });
    res.json({ isCorrect });
  } catch (err) {
    next(err);
  }
});

// Autosave progress (answers, essays, game state) on active draft run
router.put('/:id/progress', auth, async (req, res, next) => {
  try {
    const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
    if (!sim || !(await hasAccess(req.user, sim))) return res.status(403).json({ error: 'Not allowed.' });
    const { answers, state } = req.body || {};
    const run = await getOrCreateDraftRun(sim.id, req.user.id);
    const updated = await prisma.run.update({
      where: { id: run.id },
      data: { answers: { ...(run.answers || {}), ...(answers || {}) }, state: state ?? run.state }
    });
    res.json({ run: updated });
  } catch (err) {
    next(err);
  }
});

// Submit active draft with Student ID & chosen recipient(s) (creator, lecturers, or multiple colleagues)
router.post('/:id/submit', auth, async (req, res, next) => {
  try {
    const { studentName, studentId, recipientId, recipientIds, recipientEmail } = req.body || {};
    if (!studentId || !String(studentId).trim()) {
      return res.status(400).json({ error: 'Enter your Student ID.' });
    }
    const sim = await prisma.simulation.findUnique({
      where: { id: req.params.id },
      include: { creator: { select: { id: true, name: true, email: true } } }
    });
    if (!sim || !(await hasAccess(req.user, sim))) return res.status(403).json({ error: 'Not allowed.' });

    const run = await getOrCreateDraftRun(sim.id, req.user.id);
    const recipientsList = await resolveRecipientsList({
      recipientId,
      recipientIds,
      recipientEmail,
      fallbackCreator: sim.creator
    });
    const primary = recipientsList[0] || null;

    const priorCount = await prisma.run.count({
      where: { simulationId: sim.id, userId: req.user.id, status: { in: ['SUBMITTED', 'GRADED'] } }
    });
    const attemptNo = priorCount + 1;
    const now = new Date();
    const cleanStudentName = (studentName || req.user.name).trim();
    const cleanStudentId = String(studentId).trim();

    const updated = await prisma.run.update({
      where: { id: run.id },
      data: {
        studentName: cleanStudentName,
        studentId: cleanStudentId,
        recipientId: primary?.id || null,
        recipientName: primary?.name || null,
        recipientEmail: primary?.email || null,
        attemptNumber: attemptNo,
        status: 'SUBMITTED',
        submittedAt: now
      }
    });

    for (let i = 1; i < recipientsList.length; i += 1) {
      const extra = recipientsList[i];
      await prisma.run.create({
        data: {
          simulationId: sim.id,
          userId: req.user.id,
          studentName: cleanStudentName,
          studentId: cleanStudentId,
          answers: run.answers ?? {},
          verified: run.verified ?? {},
          state: run.state ?? {},
          score: run.score ?? null,
          recipientId: extra?.id || null,
          recipientName: extra?.name || null,
          recipientEmail: extra?.email || null,
          attemptNumber: attemptNo,
          status: 'SUBMITTED',
          submittedAt: now
        }
      });
    }

    res.json({
      run: updated,
      sentCount: recipientsList.length,
      recipientNames: recipientsList.map((r) => r.name).filter(Boolean)
    });
  } catch (err) {
    next(err);
  }
});

// ── Creator / Assigned Lecturer: submissions with Student IDs, and grading ──
router.get('/:id/runs', auth, requireApprovedCreator, async (req, res, next) => {
  try {
    const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
    if (!sim) return res.status(404).json({ error: 'Not found.' });

    const isOwnerOrAdmin = canManage(req.user, sim);
    const where = isOwnerOrAdmin
      ? { simulationId: sim.id, status: { in: ['SUBMITTED', 'GRADED'] } }
      : { simulationId: sim.id, recipientId: req.user.id, status: { in: ['SUBMITTED', 'GRADED'] } };

    const runs = await prisma.run.findMany({
      where,
      orderBy: { submittedAt: 'desc' },
      include: {
        user: { select: { email: true } },
        recipient: { select: { id: true, name: true, email: true } }
      }
    });

    const targets = getTargetKeys(sim.content);
    res.json({
      runs: runs.map((r) => attachAutoScore(r, targets))
    });
  } catch (err) {
    next(err);
  }
});

router.put('/runs/:runId/grade', auth, requireApprovedCreator, async (req, res, next) => {
  try {
    const run = await prisma.run.findUnique({ where: { id: req.params.runId }, include: { simulation: true } });
    const canGrade = run && (canManage(req.user, run.simulation) || run.recipientId === req.user.id);
    if (!canGrade) return res.status(404).json({ error: 'Not found.' });
    const score = Math.max(0, Math.min(100, Number(req.body.score)));
    if (Number.isNaN(score)) return res.status(400).json({ error: 'Score must be 0-100.' });
    const updated = await prisma.run.update({
      where: { id: run.id },
      data: { score, feedback: req.body.feedback || null, status: 'GRADED' }
    });
    res.json({ run: updated });
  } catch (err) {
    next(err);
  }
});

// Admin or delegated lecturer updates a simulation's Graded Test duration (minutes)
router.put('/:id/test-timer', auth, async (req, res, next) => {
  try {
    const sim = await prisma.simulation.findUnique({ where: { id: req.params.id } });
    if (!sim) return res.status(404).json({ error: 'Simulation not found.' });
    const allowed =
      req.user.role === 'ADMIN' ||
      (req.user.role === 'CREATOR' && req.user.canManageTestTimer && sim.creatorId === req.user.id);
    if (!allowed) {
      return res.status(403).json({ error: 'Only Admin or a delegated Lecturer can regulate the test timer.' });
    }
    const mins = Math.max(1, Math.min(240, Number(req.body?.durationMins) || 30));
    const updated = await prisma.simulation.update({
      where: { id: sim.id },
      data: { testDurationMins: mins }
    });
    res.json({ testDurationMins: updated.testDurationMins });
  } catch (err) {
    next(err);
  }
});

// Admin or simulation lecturer unlocks a locked Graded Test so a student can retake / submit again
router.put('/runs/:runId/allow-retake', auth, async (req, res, next) => {
  try {
    const run = await prisma.run.findUnique({ where: { id: req.params.runId }, include: { simulation: true } });
    if (!run) return res.status(404).json({ error: 'Submission not found.' });
    const allowed =
      req.user.role === 'ADMIN' ||
      (req.user.role === 'CREATOR' && (run.simulation.creatorId === req.user.id || run.recipientId === req.user.id));
    if (!allowed) return res.status(403).json({ error: 'Not allowed.' });

    const updated = await prisma.run.update({
      where: { id: run.id },
      data: { allowRetake: true, testLocked: false }
    });
    res.json({ run: updated });
  } catch (err) {
    next(err);
  }
});

// Auto-grade a full Graded Test submitted all at once (no prior verify step)
router.post('/:id/test-submit', auth, async (req, res, next) => {
  try {
    const {
      answers = {},
      workings = {},
      studentName,
      studentId,
      recipientId,
      recipientIds,
      recipientEmail,
      forceSubmit = false,
      autoReason = null
    } = req.body || {};
    const sim = await prisma.simulation.findUnique({
      where: { id: req.params.id },
      include: { creator: { select: { id: true, name: true, email: true } } }
    });
    if (!sim || !(await hasAccess(req.user, sim))) {
      return res.status(403).json({ error: 'Not allowed.' });
    }

    // Enforce lock: student cannot retake/resubmit until Admin or Lecturer unlocks
    const priorTestRuns = await prisma.run.findMany({
      where: { simulationId: sim.id, userId: req.user.id, status: { in: ['SUBMITTED', 'GRADED'] } },
      orderBy: { submittedAt: 'desc' }
    });
    const latestTest = priorTestRuns.find((r) => r.state?.mode === 'GRADED_TEST');
    if (latestTest && latestTest.testLocked && !latestTest.allowRetake) {
      return res.status(403).json({
        error: 'Your test is locked after submission. Ask your Admin or Lecturer to allow a retake.'
      });
    }

    const testQuestions = sim.content?.gradedTest?.questions || [];
    if (testQuestions.length === 0) {
      return res.status(400).json({ error: 'This simulation does not have a Graded Test configured.' });
    }

    const targets = [];
    for (const q of testQuestions) {
      for (const s of q.subQuestions || []) {
        if (s.type !== 'CALCULATION') continue;
        for (const t of s.targets || []) {
          targets.push({ q, s, t, key: `${q.id}::${s.id}::${t.id}` });
        }
      }
    }

    if (!forceSubmit) {
      const answeredCount = targets.filter((item) => {
        const val = answers[item.key];
        return val !== undefined && val !== null && String(val).trim() !== '';
      }).length;
      if (answeredCount === 0) {
        return res.status(400).json({
          error: 'Please answer at least 1 question before submitting.'
        });
      }
    }

    const verifiedMap = {};
    const breakdown = [];
    let correct = 0;

    for (const { q, s, t, key } of targets) {
      const submittedValue = String(answers[key] ?? '').trim();
      const isCorrect = submittedValue !== '' && checkNumeric(submittedValue, t.expectedValue, s.decimalPlaces ?? 2, {
        altValues: t.altValues,
        tolerance: s.tolerance
      });
      if (isCorrect) correct += 1;
      verifiedMap[key] = { isCorrect };
      breakdown.push({
        key,
        questionNumber: q.questionNumber,
        questionTitle: q.title,
        label: t.label || s.prompt,
        unit: t.unit || '',
        submittedValue: submittedValue || '—',
        expectedValue: t.expectedValue,
        isCorrect
      });
    }

    const total = targets.length;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

    const recipientsList = await resolveRecipientsList({
      recipientId,
      recipientIds,
      recipientEmail,
      fallbackCreator: sim.creator
    });
    const primary = recipientsList[0] || null;

    const reasonLabel =
      autoReason === 'TIME_UP'
        ? ' (Auto-submitted: Time expired)'
        : autoReason === 'LEFT_EXAM'
        ? ' (Auto-submitted: Left exam page/tab)'
        : '';

    const testState = {
      mode: 'GRADED_TEST',
      workings,
      autoReason,
      testResult: { correct, total, percentage, scoreText: `${correct}/${total}` }
    };
    const testFeedback = `Graded Test: ${correct}/${total} (${percentage}%)${reasonLabel}`;
    const testSubmittedAt = new Date();

    const gradedRun = await prisma.run.create({
      data: {
        simulationId: sim.id,
        userId: req.user.id,
        recipientId: primary?.id || null,
        recipientName: primary?.name || null,
        recipientEmail: primary?.email || null,
        attemptNumber: priorTestRuns.length + 1,
        studentName: (studentName || req.user.name).trim(),
        studentId: studentId ? String(studentId).trim() : null,
        answers,
        verified: verifiedMap,
        state: testState,
        status: 'GRADED',
        score: percentage,
        feedback: testFeedback,
        testLocked: true,
        allowRetake: false,
        submittedAt: testSubmittedAt
      }
    });

    for (let i = 1; i < recipientsList.length; i += 1) {
      const extra = recipientsList[i];
      await prisma.run.create({
        data: {
          simulationId: sim.id,
          userId: req.user.id,
          recipientId: extra?.id || null,
          recipientName: extra?.name || null,
          recipientEmail: extra?.email || null,
          attemptNumber: priorTestRuns.length + 1,
          studentName: (studentName || req.user.name).trim(),
          studentId: studentId ? String(studentId).trim() : null,
          answers,
          verified: verifiedMap,
          state: testState,
          status: 'GRADED',
          score: percentage,
          feedback: testFeedback,
          testLocked: true,
          allowRetake: false,
          submittedAt: testSubmittedAt
        }
      });
    }

    res.json({
      run: gradedRun,
      result: {
        correct,
        total,
        percentage,
        scoreText: `${correct}/${total}`,
        autoReason,
        breakdown
      }
    });
  } catch (err) {
    next(err);
  }
});

// Inspect a specific submitted run (for author, chosen lecturer/colleague recipient, creator, or admin)
router.get('/runs/:runId', auth, async (req, res, next) => {
  try {
    const run = await prisma.run.findUnique({
      where: { id: req.params.runId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        recipient: { select: { id: true, name: true, email: true } },
        simulation: { include: { subject: true } }
      }
    });
    if (!run) return res.status(404).json({ error: 'Submission not found.' });
    const userEmail = (req.user.email || '').toLowerCase();
    const allowed =
      req.user.role === 'ADMIN' ||
      run.userId === req.user.id ||
      run.recipientId === req.user.id ||
      (run.recipientEmail && run.recipientEmail.toLowerCase() === userEmail) ||
      run.simulation.creatorId === req.user.id;
    if (!allowed) return res.status(403).json({ error: 'Not allowed.' });

    const reveal = req.user.role === 'ADMIN' || run.simulation.creatorId === req.user.id;
    res.json({
      run,
      simulation: {
        ...run.simulation,
        content: sanitizeForStudent(run.simulation.content, reveal)
      }
    });
  } catch (err) {
    next(err);
  }
});

// Admin (or the simulation's owner) permanently deletes a submission so the student can submit again
router.delete('/runs/:runId', auth, async (req, res, next) => {
  try {
    const run = await prisma.run.findUnique({ where: { id: req.params.runId }, include: { simulation: true } });
    if (!run) return res.status(404).json({ error: 'Submission not found.' });
    const allowed =
      req.user.role === 'ADMIN' ||
      (req.user.role === 'CREATOR' && run.simulation.creatorId === req.user.id);
    if (!allowed) return res.status(403).json({ error: 'Only an Admin or the simulation lecturer can delete a submission.' });
    await prisma.run.delete({ where: { id: run.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Generate an OpenAI-assisted executive intro (Rationale Notes, Decisions Taken & Resulting Outcomes)
router.post('/ai-intro', auth, async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.json({ ok: false, fallback: true, reason: 'OPENAI_API_KEY not configured' });
  }

  try {
    const { simTitle, studentName, gameState, memo, testResult } = req.body || {};
    const rounds = Array.isArray(gameState?.roundsHistory) ? gameState.roundsHistory : [];
    const simulated = rounds.filter((r) => r.round > 0);
    const compactRounds = simulated.map((r) => ({
      quarter: r.round,
      budget: r.budget,
      rationale: r.rationale || '',
      revenue: r.revenue,
      netProfit: r.netProfit,
      marketShare: r.marketShare,
      retentionRate: r.retentionRate,
      defectionRate: r.defectionRate,
      aipt: r.aipt,
      cac: r.cac,
      clv: r.clv,
      elementScore: r.elementAudit?.elementScore,
      elements: r.elementAudit?.selectedElements,
    }));

    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are an academic business & marketing simulation analyst for Baobab Simulations. Write a concise, cohesive British-English executive summary paragraph (3 to 5 flowing sentences, NOT bullet points or separate sections) that naturally weaves together the student\'s rationale notes, the decisions taken, and the resulting outcomes. Always format all currency amounts in Ghana Cedis (GH₵), never £ or $. Return ONLY valid JSON with keys: headline, narrative.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              simulation: simTitle || 'Business Simulation',
              student: studentName || req.user.name,
              memo: memo || '',
              testResult: testResult || null,
              quartersSimulated: compactRounds,
            }),
          },
        ],
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error('OpenAI API error:', resp.status, errText);
      return res.json({ ok: false, fallback: true });
    }

    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(raw);
    const narrative =
      parsed.narrative ||
      [parsed.rationaleSummary, parsed.decisionsSummary, parsed.outcomesSummary].filter(Boolean).join(' ');
    if (!narrative) {
      return res.json({ ok: false, fallback: true });
    }

    res.json({
      ok: true,
      summary: {
        headline: String(parsed.headline || `AI-Assisted Executive Intro — ${simTitle || 'Simulation'}`),
        narrative: String(narrative),
      },
    });
  } catch (err) {
    console.error('ai-intro error:', err);
    res.json({ ok: false, fallback: true });
  }
});

function slugId(prefix = 'q') {
  return `${prefix}_${crypto.randomBytes(3).toString('hex')}`;
}

function normalizeGeneratedQuestions(rawQuestions = []) {
  return (Array.isArray(rawQuestions) ? rawQuestions : []).map((q, qi) => ({
    id: String(q?.id || slugId(`q${qi + 1}`)),
    title: String(q?.title || `Question ${qi + 1}`),
    scenario: String(q?.scenario || ''),
    ...(q?.tableData && Array.isArray(q.tableData.headers) && Array.isArray(q.tableData.rows)
      ? {
          tableData: {
            headers: q.tableData.headers.map((h) => String(h)),
            rows: q.tableData.rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c)) : [])),
          },
        }
      : {}),
    subQuestions: (Array.isArray(q?.subQuestions) ? q.subQuestions : []).map((s, si) => {
      const type = s?.type === 'ESSAY' ? 'ESSAY' : 'CALCULATION';
      return {
        id: String(s?.id || slugId(`s${si + 1}`)),
        label: String(s?.label || String.fromCharCode(97 + si)),
        type,
        prompt: String(s?.prompt || ''),
        points: Number(s?.points) || 20,
        decimalPlaces: Number.isFinite(Number(s?.decimalPlaces)) ? Number(s.decimalPlaces) : 2,
        formulaHint: String(s?.formulaHint || ''),
        officialWorking: String(s?.officialWorking || ''),
        rubricGuide: String(s?.rubricGuide || ''),
        targets:
          type === 'CALCULATION'
            ? (Array.isArray(s?.targets) ? s.targets : []).map((t, ti) => ({
                id: String(t?.id || slugId(`t${ti + 1}`)),
                label: String(t?.label || 'Answer'),
                expectedValue: Number(String(t?.expectedValue ?? 0).replace(/[GH₵%,\s]/gi, '')) || 0,
                unit: String(t?.unit || ''),
                ...(t?.tolerance !== undefined ? { tolerance: Number(t.tolerance) || 0.5 } : {}),
              }))
            : [],
      };
    }),
  }));
}

// Parse an uploaded case document / image with AI, learn from existing simulations (especially the 2nd simulation), and save to this simulation
router.post('/:id/ai-from-document', auth, requireApprovedCreator, async (req, res, next) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'OPENAI_API_KEY is not configured on the server.' });
    }

    const sim = await prisma.simulation.findUnique({
      where: { id: req.params.id },
      include: { documents: { orderBy: { createdAt: 'desc' } }, subject: true },
    });
    if (!sim) return res.status(404).json({ error: 'Simulation not found.' });
    if (!canManage(req.user, sim)) return res.status(403).json({ error: 'Not allowed.' });

    const { targetDocId, documentId, tier: reqTier } = req.body || {};
    const tier = ['Basic', 'Intermediate', 'Expert'].includes(reqTier)
      ? reqTier
      : ['Basic', 'Intermediate', 'Expert'].includes(sim.content?.tier)
      ? sim.content.tier
      : 'Basic';

    const targetDoc = (documentId || targetDocId)
      ? sim.documents.find((d) => d.id === (documentId || targetDocId))
      : sim.documents[0];
    if (!targetDoc) {
      return res.status(400).json({ error: 'Upload a case study document first.' });
    }

    const filePath = path.join(UPLOAD_DIR, targetDoc.storedName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Uploaded file not found on server.' });
    }

    const extracted = await extractDocumentContent(filePath, targetDoc.filename, targetDoc.mimeType);
    if (extracted.kind === 'text' && !extracted.text) {
      return res.status(400).json({ error: 'Could not extract readable text from this file.' });
    }

    // Load existing simulations as structural exemplars — juxtaposing to the 1st simulation
    const allSims = await prisma.simulation.findMany({
      where: { id: { not: sim.id } },
      orderBy: { createdAt: 'asc' },
      include: { subject: { select: { name: true } } },
    });
    const refSim = allSims[0] || null;
    const refExample = refSim
      ? {
          title: refSim.title,
          subject: refSim.subject?.name,
          description: refSim.description,
          intro: refSim.content?.intro,
          sampleQuestions: (refSim.content?.questions || []).slice(0, 2),
          sampleGradedTest: refSim.content?.gradedTest
            ? {
                title: refSim.content.gradedTest.title,
                sampleQuestions: (refSim.content.gradedTest.questions || []).slice(0, 2),
              }
            : null,
        }
      : null;

    const tierGuidance =
      tier === 'Expert'
        ? 'EXPERT level: Design rigorous, multi-step quantitative and strategic analysis questions with minimal formula hints, complex multi-variable calculations, and an advanced Graded Test.'
        : tier === 'Intermediate'
        ? 'INTERMEDIATE level: Design multi-step analytical and calculation questions requiring table interpretation, moderate formula hints, and a balanced Graded Test.'
        : 'BASIC level: Design foundational, accessible questions with clear step-by-step prompts, helpful formula hints, and a straightforward Graded Test.';

    const systemPrompt = `You are an expert university case-study and simulation designer for Baobab Simulations (subjects include Accounting, Finance, Marketing, Management, Economics).
Study the REFERENCE SIMULATION structure carefully (this is how Baobab Simulations structures case studies, financial tables, calculation questions with exact expected values & units, and graded tests).
Now read the UPLOADED CASE DOCUMENT thoroughly and convert it into a complete, ready-to-publish simulation in the exact same JSON schema, including a custom Decision Game tailored specifically to the uploaded document's subject (${sim.subject?.name || 'General'}) and ${tier} difficulty tier.
Target Difficulty Tier: ${tier}. ${tierGuidance}
Use Ghana Cedis (GH₵) when currency is unspecified unless the document clearly specifies another currency.
Compute all expected numeric answers accurately from the figures in the document and show the formula & officialWorking.
Return ONLY valid JSON with this exact shape:
{
  "title": "string",
  "description": "string (1-2 concise sentences)",
  "content": {
    "intro": "string (rich case background & key figures)",
    "questions": [
      {
        "title": "string",
        "scenario": "string",
        "tableData": { "headers": ["Col1", "Col2"], "rows": [["val1", "val2"]] },
        "subQuestions": [
          {
            "label": "a",
            "type": "CALCULATION",
            "prompt": "string",
            "points": 20,
            "decimalPlaces": 2,
            "formulaHint": "string",
            "officialWorking": "string",
            "rubricGuide": "",
            "targets": [{ "label": "string", "expectedValue": 0, "unit": "GH₵ or % or days or units", "tolerance": 0.5 }]
          }
        ]
      }
    ],
    "gradedTest": {
      "title": "string",
      "questions": [ ...same question shape with 2-5 test questions... ]
    },
    "decisionGame": {
      "title": "string (e.g. Accounting & Working Capital Decision Simulation)",
      "tagline": "string (1-sentence strategic challenge for this subject & case)",
      "budgetCeiling": 150000,
      "maxRounds": 4,
      "departments": [
        { "key": "dept_1", "title": "string (domain-specific decision area)", "subtitle": "string (concise impact description)", "effect": "product" }
      ],
      "initiatives": [
        { "id": "init_1", "name": "string (strategic initiative)", "cost": 25000, "description": "string", "impact": "string (e.g. +3.5% margin & efficiency)" }
      ],
      "quarters": [
        { "round": 1, "title": "string", "objective": "string", "challenge": "string", "externalEvent": "string" }
      ]
    }
  }
}
For decisionGame.departments (6 to 8 items), each "effect" MUST be one of: "acquisition", "retention", "care", "social", "brand", "product", "partnerships", "analytics". Provide 4 items in decisionGame.quarters (round 1..4) and 3-5 items in decisionGame.initiatives.`;

    const userParts = [
      {
        type: 'text',
        text: JSON.stringify({
          targetSubject: sim.subject?.name || 'General',
          targetTier: tier,
          uploadedFilename: targetDoc.filename,
          referenceSimulationExemplar: refExample,
          documentText: extracted.kind === 'text' ? extracted.text.slice(0, 28000) : 'See attached image.',
        }),
      },
    ];
    if (extracted.kind === 'image' && extracted.dataUrl) {
      userParts.push({ type: 'image_url', image_url: { url: extracted.dataUrl } });
    }

    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userParts },
        ],
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error('OpenAI ai-from-document error:', resp.status, errText);
      return res.status(502).json({ error: 'AI service failed to process the document. Please try again.' });
    }

    const data = await resp.json();
    const parsed = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
    const rawContent = parsed.content || {};
    const normalizedQuestions = normalizeGeneratedQuestions(rawContent.questions || []);
    if (normalizedQuestions.length === 0) {
      return res.status(422).json({ error: 'AI could not extract questions from this document. Try a clearer case document.' });
    }

    const rawDg = rawContent.decisionGame;
    const normalizedDecisionGame =
      rawDg && Array.isArray(rawDg.departments) && rawDg.departments.length > 0
        ? {
            tier,
            title: String(rawDg.title || `${parsed.title || sim.title} — Decision Simulation`),
            tagline: String(rawDg.tagline || ''),
            budgetCeiling: Number(rawDg.budgetCeiling) || 150000,
            maxRounds: Math.min(8, Math.max(1, Number(rawDg.maxRounds) || 4)),
            departments: rawDg.departments.map((d, i) => ({
              key: String(d?.key || `dept_${i + 1}`).replace(/[^a-zA-Z0-9_]/g, '_'),
              title: String(d?.title || `Decision Area ${i + 1}`),
              subtitle: String(d?.subtitle || ''),
              effect: ['acquisition', 'retention', 'care', 'social', 'brand', 'product', 'partnerships', 'analytics'].includes(d?.effect)
                ? d.effect
                : 'product',
            })),
            initiatives: (Array.isArray(rawDg.initiatives) ? rawDg.initiatives : []).map((init, i) => ({
              id: String(init?.id || `init_${i + 1}`).replace(/[^a-zA-Z0-9_]/g, '_'),
              name: String(init?.name || `Initiative ${i + 1}`),
              cost: Math.max(1000, Number(init?.cost) || 20000),
              description: String(init?.description || ''),
              impact: String(init?.impact || ''),
            })),
            quarters: (Array.isArray(rawDg.quarters) ? rawDg.quarters : []).map((qItem, i) => ({
              round: Number(qItem?.round) || i + 1,
              title: String(qItem?.title || `Quarter ${i + 1}`),
              objective: String(qItem?.objective || ''),
              challenge: String(qItem?.challenge || ''),
              externalEvent: String(qItem?.externalEvent || ''),
            })),
          }
        : undefined;

    const nextContent = {
      ...(sim.content && typeof sim.content === 'object' ? sim.content : {}),
      tier,
      intro: String(rawContent.intro || sim.content?.intro || ''),
      questions: normalizedQuestions,
      ...(normalizedDecisionGame ? { decisionGame: normalizedDecisionGame } : {}),
      ...(rawContent.gradedTest?.questions?.length
        ? {
            gradedTest: {
              title: String(rawContent.gradedTest.title || `${parsed.title || sim.title} — Graded Test`),
              questions: normalizeGeneratedQuestions(rawContent.gradedTest.questions),
            },
          }
        : {}),
    };

    const nextTitle = String(parsed.title || sim.title || targetDoc.filename.replace(/\.[^.]+$/, ''));
    const nextDescription = String(parsed.description || sim.description || '');

    const updated = await prisma.simulation.update({
      where: { id: sim.id },
      data: {
        title: nextTitle,
        description: nextDescription,
        content: nextContent,
      },
      include: { documents: true, subject: true },
    });

    res.json({
      ok: true,
      simulation: updated,
      referenceUsed: refSim?.title || null,
    });
  } catch (err) {
    next(err);
  }
});

// Simple bounded in-memory cache for generated TTS MP3 buffers
const ttsAudioCache = new Map();
const TTS_ALLOWED_VOICES = new Set(['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer']);

// POST /api/simulations/tts — Generate natural neural speech via OpenAI Audio API
router.post('/tts', auth, async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'OPENAI_API_KEY is not configured', fallback: true });
  }

  try {
    const rawText = String(req.body?.text || '').replace(/\s+/g, ' ').trim();
    if (!rawText) {
      return res.status(400).json({ error: 'Text is required for speech synthesis.' });
    }

    const input = rawText.slice(0, 4096);
    const reqVoice = String(req.body?.voice || 'nova').toLowerCase();
    const voice = TTS_ALLOWED_VOICES.has(reqVoice) ? reqVoice : 'nova';
    const rawSpeed = Number(req.body?.speed);
    const speed = Number.isFinite(rawSpeed) ? Math.min(2, Math.max(0.5, rawSpeed)) : 1;

    const cacheKey = `${voice}::${speed}::${input}`;
    if (ttsAudioCache.has(cacheKey)) {
      const cached = ttsAudioCache.get(cacheKey);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('X-TTS-Cache', 'hit');
      return res.send(cached);
    }

    const preferredModel = process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts';
    const modelsToTry = preferredModel === 'tts-1' ? ['tts-1'] : [preferredModel, 'tts-1'];

    let audioBuffer = null;
    let lastErr = '';

    for (const model of modelsToTry) {
      const resp = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          voice,
          input,
          speed,
          response_format: 'mp3',
        }),
      });

      if (resp.ok) {
        const arrBuf = await resp.arrayBuffer();
        audioBuffer = Buffer.from(arrBuf);
        break;
      }
      lastErr = await resp.text().catch(() => `HTTP ${resp.status}`);
    }

    if (!audioBuffer) {
      return res.status(502).json({ error: 'OpenAI TTS failed', detail: lastErr.slice(0, 200), fallback: true });
    }

    if (ttsAudioCache.size >= 40) {
      const oldestKey = ttsAudioCache.keys().next().value;
      ttsAudioCache.delete(oldestKey);
    }
    ttsAudioCache.set(cacheKey, audioBuffer);

    res.setHeader('Content-Type', 'audio/mpeg');
    res.send(audioBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message || 'TTS generation failed', fallback: true });
  }
});

module.exports = router;
