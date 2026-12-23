export type RarityTier = "Legendary" | "Epic" | "Rare" | "Uncommon" | "Common";

export type Rarity = {
  /** Share of all valid connections (baseline + players) that match this one. */
  percent: number;
  tier: RarityTier;
  /** Real players (including you) who found this connection today. */
  playerCount: number;
  /** Real valid submissions for this round today. */
  playerTotal: number;
  /** Whether a seeded baseline count was included for this connection. */
  seeded: boolean;
  /** True when too few real players have answered for a stable figure. */
  provisional: boolean;
  firstFinder: boolean;
};

export type RoundResult = {
  round: number;
  status: "judged" | "timeout";
  answer: string;
  explanation: string;
  valid: boolean;
  normalizedAnswer: string;
  verdict: string;
  feedback: string;
  validityScore: number;
  points: number;
  rarity: Rarity | null;
  submittedAt: string;
};

export type PublicRound = {
  index: number;
  start: string;
  startHint: string;
  end: string;
  endHint: string;
};

export type PlayerStats = {
  currentStreak: number;
  bestStreak: number;
  gamesPlayed: number;
  totalScore: number;
  bestScore: number;
  lastCompleted: string | null;
};

export type HistoryEntry = {
  puzzleId: string;
  number: number;
  score: number;
  maxScore: number;
  tiers: (RarityTier | null)[];
};

export type ActiveRound = {
  round: number;
  startedAt: number;
  deadline: number;
};

export type DailyPuzzleResponse = {
  puzzleId: string;
  number: number;
  rounds: PublicRound[];
  roundSeconds: number;
  maxPointsPerRound: number;
  nextResetAt: string;
  serverNow: number;
  results: RoundResult[];
  activeRound: ActiveRound | null;
  stats: PlayerStats;
  history: HistoryEntry[];
};

export type SubmitResponse = {
  result: RoundResult;
  dayComplete: boolean;
  stats: PlayerStats;
  history: HistoryEntry[];
};

export type RoundStartResponse = {
  activeRound: ActiveRound;
  serverNow: number;
};
