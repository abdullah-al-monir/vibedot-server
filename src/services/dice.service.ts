import { TRANSACTION_TYPES } from '../config/constants';
import { transferCoins } from './wallet.service';
import { awardXp } from './xp.service';

/**
 * Server-side dice roll. NEVER trust the client for this.
 * Returns a value between 1 and 6 using crypto-safe randomness.
 */
export const rollDice = () => {
  // Use crypto.getRandomValues for fairness (not Math.random)
  const array = new Uint8Array(1);
  crypto.getRandomValues(array);
  return (array[0] % 6) + 1;
};

/**
 * Process a dice challenge between two users.
 * Both players bet an equal amount. Winner takes all.
 */
export const processDiceChallenge = async (challengerId, opponentId, betAmount, roomId) => {
  const challengerRoll = rollDice();
  const opponentRoll = rollDice();

  let winnerId, loserId, winnerRoll, loserRoll;

  if (challengerRoll > opponentRoll) {
    [winnerId, loserId] = [challengerId, opponentId];
    [winnerRoll, loserRoll] = [challengerRoll, opponentRoll];
  } else if (opponentRoll > challengerRoll) {
    [winnerId, loserId] = [opponentId, challengerId];
    [winnerRoll, loserRoll] = [opponentRoll, challengerRoll];
  } else {
    // Tie — return bets, no transfer
    return {
      tie: true,
      challengerRoll,
      opponentRoll,
      winnerId: null,
      prize: 0,
    };
  }

  // Transfer bet from loser to winner
  let transaction = null;
  if (betAmount > 0) {
    try {
      const result = await transferCoins(loserId, winnerId, betAmount, {
        type: TRANSACTION_TYPES.GAME,
        gameType: 'dice',
        roomId,
      });
      transaction = result.transaction;
    } catch (err) {
      // Insufficient funds — proceed with no prize
      betAmount = 0;
    }
  }

  // Award XP to winner
  await awardXp(winnerId, 'DICE_WIN').catch(() => {});

  return {
    tie: false,
    challengerRoll,
    opponentRoll,
    winnerId,
    loserId,
    prize: betAmount,
    transaction,
  };
};

/**
 * Simple solo dice roll (no bet).
 */
export const soloRoll = (userId) => {
  const value = rollDice();
  return { userId, value, timestamp: new Date() };
};