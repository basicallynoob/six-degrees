export type BankRound = {
  start: string;
  startHint: string;
  end: string;
  endHint: string;
  common: string[];
  medium: string[];
};

/** Hand-checked fallback pairs used when AI generation is unavailable. */
export const PUZZLE_BANK: BankRound[] = [
  {
    start: "Chess",
    startHint: "Board game",
    end: "The Cold War",
    endHint: "Geopolitics",
    common: ["Bobby Fischer", "Boris Spassky", "Garry Kasparov", "Anatoly Karpov", "Reykjavik"],
    medium: ["The Queen's Gambit", "Viktor Korchnoi", "Henry Kissinger"],
  },
  {
    start: "Honeybees",
    startHint: "Insect",
    end: "Napoleon Bonaparte",
    endHint: "Emperor",
    common: ["Imperial bee emblem", "Coronation robe", "First French Empire"],
    medium: ["Childeric I", "Merovingian dynasty", "Fleur-de-lis"],
  },
  {
    start: "The Moon Landing",
    startHint: "Event, 1969",
    end: "Stanley Kubrick",
    endHint: "Film director",
    common: ["2001: A Space Odyssey", "Moon landing conspiracy theories", "NASA", "Arthur C. Clarke"],
    medium: ["Barry Lyndon", "Carl Zeiss Planar 50mm f/0.7", "Douglas Trumbull"],
  },
  {
    start: "Bananas",
    startHint: "Fruit",
    end: "Guatemala",
    endHint: "Country",
    common: ["United Fruit Company", "Banana republic", "1954 Guatemalan coup", "Chiquita"],
    medium: ["Sam Zemurray", "Jacobo Arbenz", "CIA"],
  },
  {
    start: "Mount Everest",
    startHint: "Mountain",
    end: "Beekeeping",
    endHint: "Craft",
    common: ["Edmund Hillary", "Tenzing Norgay"],
    medium: ["New Zealand", "1953 British Everest expedition"],
  },
  {
    start: "The Beatles",
    startHint: "Band",
    end: "Rishikesh",
    endHint: "Town, India",
    common: ["Maharishi Mahesh Yogi", "Transcendental Meditation", "George Harrison", "The White Album"],
    medium: ["Mia Farrow", "Donovan", "Ravi Shankar"],
  },
  {
    start: "Santa Claus",
    startHint: "Folklore",
    end: "Coca-Cola",
    endHint: "Soft drink",
    common: ["Haddon Sundblom", "Christmas advertising", "Red suit"],
    medium: ["Thomas Nast", "Holidays Are Coming"],
  },
  {
    start: "Albert Einstein",
    startHint: "Physicist",
    end: "Israel",
    endHint: "Country",
    common: ["Presidency of Israel", "Hebrew University of Jerusalem", "Zionism", "Chaim Weizmann"],
    medium: ["David Ben-Gurion", "Albert Einstein Archives"],
  },
  {
    start: "Penguins",
    startHint: "Bird",
    end: "Gotham City",
    endHint: "Fictional city",
    common: ["The Penguin", "Oswald Cobblepot", "Batman", "Danny DeVito"],
    medium: ["Burgess Meredith", "Batman Returns", "Colin Farrell"],
  },
  {
    start: "Velcro",
    startHint: "Fastener",
    end: "Dogs",
    endHint: "Animal",
    common: ["George de Mestral", "Burdock burrs"],
    medium: ["Biomimicry", "Swiss Alps"],
  },
  {
    start: "The Mona Lisa",
    startHint: "Painting",
    end: "Pablo Picasso",
    endHint: "Artist",
    common: ["1911 Mona Lisa theft", "Guillaume Apollinaire", "The Louvre"],
    medium: ["Vincenzo Peruggia", "Iberian statuettes", "Gery Pieret"],
  },
  {
    start: "Tetris",
    startHint: "Video game",
    end: "The Soviet Union",
    endHint: "State",
    common: ["Alexey Pajitnov", "Elorg", "Game Boy"],
    medium: ["Korobeiniki", "Henk Rogers", "Robert Maxwell"],
  },
  {
    start: "William Shakespeare",
    startHint: "Playwright",
    end: "Uranus",
    endHint: "Planet",
    common: ["Titania", "Oberon", "Miranda", "Moons of Uranus"],
    medium: ["Ariel", "Puck", "John Herschel"],
  },
  {
    start: "Stonehenge",
    startHint: "Monument",
    end: "Heavy Metal",
    endHint: "Music genre",
    common: ["This Is Spinal Tap", "Black Sabbath"],
    medium: ["Born Again tour", "Ian Gillan"],
  },
  {
    start: "Ketchup",
    startHint: "Condiment",
    end: "Pittsburgh",
    endHint: "City",
    common: ["Heinz", "H. J. Heinz", "Heinz Field"],
    medium: ["57 Varieties", "Teresa Heinz"],
  },
  {
    start: "Sherlock Holmes",
    startHint: "Fictional detective",
    end: "Fairies",
    endHint: "Folklore",
    common: ["Arthur Conan Doyle", "Cottingley Fairies"],
    medium: ["Spiritualism", "Elsie Wright", "The Coming of the Fairies"],
  },
  {
    start: "The Typewriter",
    startHint: "Machine",
    end: "Mark Twain",
    endHint: "Author",
    common: ["Remington", "Life on the Mississippi", "The Adventures of Tom Sawyer"],
    medium: ["Sholes and Glidden", "Christopher Latham Sholes"],
  },
];

function hashString(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministically pick distinct bank rounds for a puzzle date. */
export function pickBankRounds(pid: string, count: number): BankRound[] {
  const pool = [...PUZZLE_BANK];
  let seed = hashString(pid);
  const picked: BankRound[] = [];
  while (picked.length < count && pool.length) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0;
    picked.push(pool.splice(seed % pool.length, 1)[0]);
  }
  return picked;
}
