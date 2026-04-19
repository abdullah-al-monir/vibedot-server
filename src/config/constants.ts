// XP reward values
export const XP_REWARDS = {
  MESSAGE_SENT: 2,
  GIFT_SENT: 10,
  DAILY_LOGIN: 50,
  DICE_WIN: 5,
};

// VibeCoin costs
export const COIN_COSTS = {
  ROSE: 10,
  CROWN: 50,
  STAR: 25,
  HEART: 15,
  FIRE: 20,
};

// Level formula: Level = Math.floor(0.1 * Math.sqrt(totalXp))
export const calculateLevel = (totalXp) => Math.floor(0.1 * Math.sqrt(totalXp));

// Level badge thresholds for UI display
export const LEVEL_BADGES = [
  { min: 0, max: 9, label: "Newbie", color: "#6b7280" },
  { min: 10, max: 24, label: "Rising", color: "#10b981" },
  { min: 25, max: 49, label: "Active", color: "#3b82f6" },
  { min: 50, max: 99, label: "Veteran", color: "#8b5cf6" },
  { min: 100, max: Infinity, label: "Legend", color: "#f59e0b" },
];

// Chat message cap per room
export const CHAT_HISTORY_LIMIT = 100;

// Gift types
export const GIFT_TYPES = ["rose", "crown", "star", "heart", "fire"];

// Transaction types
export const TRANSACTION_TYPES = {
  GIFT: "gift",
  TRANSFER: "transfer",
  PURCHASE: "purchase",
  GAME: "game",
  REWARD: "reward",
};
