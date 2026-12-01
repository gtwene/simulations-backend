const router = require('express').Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const prisma = require('../db');
const { sign, auth } = require('../middleware/auth');

const FIREBASE_API_KEY =
  process.env.FIREBASE_API_KEY || 'AIzaSyBofXJGZNymEqLNEwklHlZkMG7GkVV4shU';

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone || null,
  role: u.role,
  creatorStatus: u.creatorStatus,
  canManageTestTimer: Boolean(u.canManageTestTimer),
  subscriptionActive: u.subscriptionActive,
  subscriptionEndsAt: u.subscriptionEndsAt
});

router.post('/signup', async (req, res, next) => {
  try {
    const { name, email, phone, password, wantsToCreate } = req.body || {};
    if (!name || !email || !phone || !password || password.length < 8) {
      return res.status(400).json({
        error: 'Name, email, phone number and a password of 8+ characters are required.'
      });
    }
    const lower = String(email).toLowerCase().trim();
    const cleanPhone = String(phone).trim();
    if (cleanPhone.length < 7) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }
    if (await prisma.user.findUnique({ where: { email: lower } })) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const settings = await prisma.platformSettings.findUnique({ where: { id: 1 } });
    const needsApproval = Boolean(settings?.requireInstructorApproval);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: lower,
        phone: cleanPhone,
        passwordHash: await bcrypt.hash(password, 12),
        role: wantsToCreate ? 'CREATOR' : 'STUDENT',
        creatorStatus: wantsToCreate ? (needsApproval ? 'PENDING' : 'APPROVED') : 'NONE'
      }
    });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body || {};
    const user = await prisma.user.findUnique({
      where: { email: String(email || '').toLowerCase().trim() }
    });
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    res.json({ token: sign(user, { rememberMe: Boolean(rememberMe) }), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const lower = String(req.body?.email || '').toLowerCase().trim();
    if (!lower) return res.status(400).json({ error: 'Please enter your email address.' });

    const user = await prisma.user.findUnique({ where: { email: lower } });
    if (!user) {
      return res.status(404).json({ error: 'No account found with that email address.' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await prisma.user.update({
      where: { id: user.id },
      data: { resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt }
    });

    const clientBase = (process.env.CLIENT_ORIGIN || 'http://localhost:3000').split(',')[0].trim();
    const resetPath = `/reset-password?token=${rawToken}`;
    console.log(`[Password Reset] ${lower} -> ${clientBase}${resetPath}`);

    res.json({
      ok: true,
      message: 'Password reset link generated (valid for 15 minutes).',
      resetPath
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = req.body || {};
    if (!token || !password || String(password).length < 8) {
      return res.status(400).json({ error: 'A valid reset token and a new password of 8+ characters are required.' });
    }

    const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
    const user = await prisma.user.findFirst({
      where: {
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { gt: new Date() }
      }
    });

    if (!user) {
      return res.status(400).json({ error: 'Reset link is invalid or has expired. Please request a new one.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(String(password), 12),
        resetTokenHash: null,
        resetTokenExpiresAt: null
      }
    });

    res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

// Verify Firebase Google Sign-In ID token and sign in / register user
router.post('/google', async (req, res, next) => {
  try {
    const { idToken, wantsToCreate, phone } = req.body || {};
    if (!idToken) {
      return res.status(400).json({ error: 'Missing Google sign-in token.' });
    }

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );
    const verifyData = await verifyRes.json().catch(() => ({}));
    const fbUser = verifyData?.users?.[0];
    if (!verifyRes.ok || !fbUser?.email) {
      return res.status(401).json({ error: 'Invalid or expired Google sign-in token.' });
    }

    const lower = String(fbUser.email).toLowerCase().trim();
    const displayName = (fbUser.displayName || lower.split('@')[0] || 'Student').trim();
    const cleanPhone = phone ? String(phone).trim() : fbUser.phoneNumber || null;

    let user = await prisma.user.findUnique({ where: { email: lower } });
    if (!user) {
      const settings = await prisma.platformSettings.findUnique({ where: { id: 1 } });
      const needsApproval = Boolean(settings?.requireInstructorApproval);
      const randomSecret = crypto.randomBytes(24).toString('hex');
      user = await prisma.user.create({
        data: {
          name: displayName,
          email: lower,
          phone: cleanPhone,
          passwordHash: await bcrypt.hash(randomSecret, 12),
          role: wantsToCreate ? 'CREATOR' : 'STUDENT',
          creatorStatus: wantsToCreate ? (needsApproval ? 'PENDING' : 'APPROVED') : 'NONE'
        }
      });
    } else if (cleanPhone && !user.phone) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { phone: cleanPhone }
      });
    }

    res.json({ token: sign(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
