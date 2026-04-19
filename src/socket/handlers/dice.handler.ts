import { soloRoll, processDiceChallenge } from '../../services/dice.service';

// Track pending challenges: Map<roomId, Map<challengerId, { opponentId, betAmount, expiresAt }>>
const pendingChallenges = new Map();

const CHALLENGE_TIMEOUT_MS = 30_000; // 30 seconds to accept

export const registerDiceHandlers = (io, socket) => {
  // Solo dice roll (no bet)
  socket.on('dice:roll', async ({ roomId }) => {
    try {
      const result = soloRoll(socket.user._id);

      io.to(roomId).emit('dice:result', {
        userId: socket.user._id,
        username: socket.user.username,
        value: result.value,
        roomId,
        type: 'solo',
      });
    } catch (error) {
      socket.emit('dice:error', { message: 'Roll failed' });
    }
  });

  // Challenge another user
  socket.on('dice:challenge', ({ roomId, opponentId, betAmount = 0 }) => {
    if (!roomId || !opponentId) return;

    if (!pendingChallenges.has(roomId)) pendingChallenges.set(roomId, new Map());
    const roomChallenges = pendingChallenges.get(roomId);

    // Remove expired challenges
    const now = Date.now();
    for (const [key, ch] of roomChallenges) {
      if (ch.expiresAt < now) roomChallenges.delete(key);
    }

    const challengeKey = socket.user._id.toString();
    roomChallenges.set(challengeKey, {
      opponentId,
      betAmount: Math.max(0, Number(betAmount)),
      expiresAt: now + CHALLENGE_TIMEOUT_MS,
    });

    // Notify the opponent
    io.to(roomId).emit('dice:challenged', {
      challengerId: socket.user._id,
      challengerName: socket.user.username,
      opponentId,
      betAmount,
      roomId,
      expiresIn: CHALLENGE_TIMEOUT_MS,
    });

    // Auto-expire
    setTimeout(() => {
      const ch = roomChallenges?.get(challengeKey);
      if (ch && ch.expiresAt <= Date.now()) {
        roomChallenges.delete(challengeKey);
        io.to(roomId).emit('dice:challenge_expired', { challengerId: socket.user._id });
      }
    }, CHALLENGE_TIMEOUT_MS);
  });

  // Accept a dice challenge
  socket.on('dice:accept', async ({ roomId, challengerId }) => {
    try {
      const roomChallenges = pendingChallenges.get(roomId);
      const challenge = roomChallenges?.get(challengerId?.toString());

      if (!challenge) {
        return socket.emit('dice:error', { message: 'Challenge not found or expired' });
      }
      if (challenge.opponentId?.toString() !== socket.user._id.toString()) {
        return socket.emit('dice:error', { message: 'This challenge is not for you' });
      }

      roomChallenges.delete(challengerId.toString());

      const result = await processDiceChallenge(
        challengerId,
        socket.user._id,
        challenge.betAmount,
        roomId
      );

      io.to(roomId).emit('dice:result', {
        type: 'challenge',
        roomId,
        challengerId,
        opponentId: socket.user._id,
        challengerRoll: result.challengerRoll,
        opponentRoll: result.opponentRoll,
        winnerId: result.winnerId,
        prize: result.prize,
        tie: result.tie,
      });
    } catch (error) {
      socket.emit('dice:error', { message: error.message || 'Dice challenge failed' });
    }
  });
};