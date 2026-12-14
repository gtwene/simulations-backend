const router = require('express').Router();
const crypto = require('crypto');
const prisma = require('../db');
const { auth } = require('../middleware/auth');
const { ACPL_BASELINE, resolveMultiplayerAcplQuarter } = require('../utils/acplMultiplayerEngine');

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeRoomCode() {
  let code = 'BAO-';
  for (let i = 0; i < 4; i += 1) {
    code += CODE_CHARS[crypto.randomInt(0, CODE_CHARS.length)];
  }
  return code;
}

function sanitizeRoom(room, viewerUserId) {
  const teams = Array.isArray(room.teams) ? room.teams : [];
  return {
    id: room.id,
    code: room.code,
    simulationId: room.simulationId,
    hostUserId: room.hostUserId,
    isHost: room.hostUserId === viewerUserId,
    level: room.level,
    teamCount: room.teamCount,
    maxQuarters: room.maxQuarters,
    currentRound: room.currentRound,
    status: room.status,
    teams: teams.map((t) => ({
      slot: t.slot,
      name: t.name,
      userId: t.userId || null,
      userName: t.userName || null,
      hasSubmitted: Boolean(t.userId && t.submittedRound === room.currentRound),
      roundsHistory: Array.isArray(t.roundsHistory) ? t.roundsHistory : [{ ...ACPL_BASELINE }],
      isMine: t.userId === viewerUserId,
    })),
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

async function getDistractors() {
  try {
    const s = await prisma.platformSettings.findUnique({ where: { id: 1 } });
    return Array.isArray(s?.distractorElements) ? s.distractorElements : [];
  } catch {
    return [];
  }
}

// Create a new live multiplayer room
router.post('/', auth, async (req, res) => {
  try {
    const { simulationId, teamCount = 3, maxQuarters = 4, teamName } = req.body || {};
    if (!simulationId) return res.status(400).json({ error: 'simulationId is required' });

    const count = Math.min(6, Math.max(2, Number(teamCount) || 3));
    const maxQ = Math.min(8, Math.max(1, Number(maxQuarters) || 4));

    let code = makeRoomCode();
    for (let i = 0; i < 5; i += 1) {
      const exists = await prisma.gameRoom.findUnique({ where: { code } });
      if (!exists) break;
      code = makeRoomCode();
    }

    const teams = Array.from({ length: count }, (_, idx) => {
      const slot = idx + 1;
      const isHostSlot = slot === 1;
      return {
        slot,
        name: isHostSlot && teamName?.trim() ? teamName.trim().slice(0, 40) : `Team ${slot}`,
        userId: isHostSlot ? req.user.id : null,
        userName: isHostSlot ? req.user.name : null,
        roundsHistory: [{ ...ACPL_BASELINE }],
        pendingDecisions: null,
        submittedRound: null,
      };
    });

    const room = await prisma.gameRoom.create({
      data: {
        code,
        simulationId,
        hostUserId: req.user.id,
        level: 2,
        teamCount: count,
        maxQuarters: maxQ,
        currentRound: 1,
        status: 'LOBBY',
        teams,
      },
    });

    res.json({ room: sanitizeRoom(room, req.user.id) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not create live room.' });
  }
});

// Join an existing room by code
router.post('/join', auth, async (req, res) => {
  try {
    const rawCode = String(req.body?.code || '').trim().toUpperCase();
    const teamName = String(req.body?.teamName || '').trim().slice(0, 40);
    if (!rawCode) return res.status(400).json({ error: 'Room code is required.' });

    const room = await prisma.gameRoom.findUnique({ where: { code: rawCode } });
    if (!room) return res.status(404).json({ error: 'Room not found. Check the room code and try again.' });

    const teams = Array.isArray(room.teams) ? [...room.teams] : [];
    const existingIdx = teams.findIndex((t) => t.userId === req.user.id);
    if (existingIdx !== -1) {
      if (teamName) teams[existingIdx] = { ...teams[existingIdx], name: teamName };
      const updated = await prisma.gameRoom.update({ where: { id: room.id }, data: { teams } });
      return res.json({ room: sanitizeRoom(updated, req.user.id) });
    }

    const openIdx = teams.findIndex((t) => !t.userId);
    if (openIdx === -1) {
      return res.status(409).json({ error: 'This live room is already full.' });
    }

    teams[openIdx] = {
      ...teams[openIdx],
      name: teamName || teams[openIdx].name || `Team ${teams[openIdx].slot}`,
      userId: req.user.id,
      userName: req.user.name,
    };

    const updated = await prisma.gameRoom.update({ where: { id: room.id }, data: { teams } });
    res.json({ room: sanitizeRoom(updated, req.user.id) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not join live room.' });
  }
});

// Poll live room state
router.get('/:code', auth, async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    res.json({ room: sanitizeRoom(room, req.user.id) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not load room.' });
  }
});

// Host starts the game (LOBBY -> ACTIVE)
router.post('/:code/start', auth, async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    if (room.hostUserId !== req.user.id) return res.status(403).json({ error: 'Only the host can start the session.' });

    const teams = Array.isArray(room.teams) ? room.teams : [];
    const joinedCount = teams.filter((t) => t.userId).length;
    if (joinedCount < 2) {
      return res.status(400).json({ error: 'Wait for at least 2 teams to join before starting.' });
    }

    const updated = await prisma.gameRoom.update({
      where: { id: room.id },
      data: { status: 'ACTIVE' },
    });
    res.json({ room: sanitizeRoom(updated, req.user.id) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not start live room.' });
  }
});

// Submit current quarter decisions; auto-resolves if all joined teams have submitted
router.post('/:code/submit', auth, async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    if (room.status === 'COMPLETED') return res.status(400).json({ error: 'This live session is already completed.' });

    const teams = Array.isArray(room.teams) ? [...room.teams] : [];
    const myIdx = teams.findIndex((t) => t.userId === req.user.id);
    if (myIdx === -1) return res.status(403).json({ error: 'You are not a player in this room.' });

    const roundDecisions = req.body?.roundDecisions || {};
    teams[myIdx] = {
      ...teams[myIdx],
      pendingDecisions: roundDecisions,
      submittedRound: room.currentRound,
    };

    const activeTeams = teams.filter((t) => t.userId);
    const allJoined = activeTeams.length >= Math.min(2, room.teamCount);
    const allSubmitted = allJoined && activeTeams.every((t) => t.submittedRound === room.currentRound);

    if (allSubmitted) {
      const distractors = await getDistractors();
      const resolvedActive = resolveMultiplayerAcplQuarter(activeTeams, room.currentRound, distractors);
      const bySlot = new Map(resolvedActive.map((t) => [t.slot, t]));
      const nextTeams = teams.map((t) => bySlot.get(t.slot) || t);
      const isFinal = room.currentRound >= room.maxQuarters;
      const updated = await prisma.gameRoom.update({
        where: { id: room.id },
        data: {
          teams: nextTeams,
          currentRound: isFinal ? room.maxQuarters : room.currentRound + 1,
          status: isFinal ? 'COMPLETED' : 'ACTIVE',
        },
      });
      return res.json({ room: sanitizeRoom(updated, req.user.id), resolved: true });
    }

    const updated = await prisma.gameRoom.update({
      where: { id: room.id },
      data: { status: 'ACTIVE', teams },
    });
    res.json({ room: sanitizeRoom(updated, req.user.id), resolved: false });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not submit quarter decisions.' });
  }
});

// Host force-advances/resolves the current quarter even if some teams haven't submitted
router.post('/:code/advance', auth, async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    if (room.hostUserId !== req.user.id) return res.status(403).json({ error: 'Only the host can force-advance the quarter.' });
    if (room.status === 'COMPLETED') return res.status(400).json({ error: 'Session already completed.' });

    const teams = Array.isArray(room.teams) ? [...room.teams] : [];
    const activeTeams = teams.filter((t) => t.userId);
    if (activeTeams.length < 1) return res.status(400).json({ error: 'No active teams in room.' });

    const distractors = await getDistractors();
    const resolvedActive = resolveMultiplayerAcplQuarter(activeTeams, room.currentRound, distractors);
    const bySlot = new Map(resolvedActive.map((t) => [t.slot, t]));
    const nextTeams = teams.map((t) => bySlot.get(t.slot) || t);
    const isFinal = room.currentRound >= room.maxQuarters;

    const updated = await prisma.gameRoom.update({
      where: { id: room.id },
      data: {
        teams: nextTeams,
        currentRound: isFinal ? room.maxQuarters : room.currentRound + 1,
        status: isFinal ? 'COMPLETED' : 'ACTIVE',
      },
    });
    res.json({ room: sanitizeRoom(updated, req.user.id), resolved: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not advance quarter.' });
  }
});

// Host resets the room back to Quarter 1
router.post('/:code/reset', auth, async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = await prisma.gameRoom.findUnique({ where: { code } });
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    if (room.hostUserId !== req.user.id) return res.status(403).json({ error: 'Only the host can reset the session.' });

    const teams = (Array.isArray(room.teams) ? room.teams : []).map((t) => ({
      ...t,
      roundsHistory: [{ ...ACPL_BASELINE }],
      pendingDecisions: null,
      submittedRound: null,
    }));

    const updated = await prisma.gameRoom.update({
      where: { id: room.id },
      data: {
        currentRound: 1,
        status: 'ACTIVE',
        teams,
      },
    });
    res.json({ room: sanitizeRoom(updated, req.user.id) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Could not reset live room.' });
  }
});

module.exports = router;
