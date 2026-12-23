/** Collapse case, accents, punctuation and leading articles into a stable counting key. */
export function canonicalKey(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^(the|a|an) /, "")
    .replace(/\s+/g, " ");
}

const GENERIC_ANSWERS = new Set(
  [
    "earth",
    "the earth",
    "planet earth",
    "world",
    "the world",
    "humans",
    "human",
    "humanity",
    "people",
    "person",
    "mankind",
    "time",
    "wikipedia",
    "google",
    "internet",
    "the internet",
    "oxygen",
    "air",
    "water",
    "life",
    "history",
    "everything",
    "nothing",
    "something",
    "god",
    "universe",
    "the universe",
    "sun",
    "the sun",
    "energy",
    "atoms",
    "matter",
    "science",
    "culture",
    "society",
    "money",
    "love",
    "death",
    "existence",
    "reality",
  ].map(canonicalKey),
);

export function isGenericAnswer(answer: string): boolean {
  return GENERIC_ANSWERS.has(canonicalKey(answer));
}

export function cleanText(value: string, max: number): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}
