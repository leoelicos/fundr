import type { Category } from './categories';

/**
 * Seed content. The first three users and first three projects are the 2022
 * originals (seeds/userData.json + seeds/projectData.json), with the original
 * goals. Emails moved to example.com so no real inbox is ever implied.
 */
export const DEMO_PASSWORD = 'password12345';

export interface SeedUser {
  name: string;
  email: string;
}

export const seedUsers: readonly SeedUser[] = [
  { name: 'Sal', email: 'sal@example.com' },
  { name: 'Lernantino', email: 'lernantino@example.com' },
  { name: 'Amiko', email: 'amiko@example.com' },
  { name: 'Priya Nair', email: 'priya@example.com' },
  { name: 'Marcus Bell', email: 'marcus@example.com' },
  { name: 'Jo Okafor', email: 'jo@example.com' },
];

export interface SeedProject {
  name: string;
  tagline: string;
  description: string;
  category: Category;
  neededFunding: number;
  /** 1-based index into seedUsers. */
  creator: number;
  createdDaysAgo: number;
  /** Days from seeding until the campaign closes; negative = already ended. */
  closesInDays: number;
}

export const seedProjects: readonly SeedProject[] = [
  {
    name: 'Music Near Me',
    tagline: 'Never miss a gig in your neighbourhood again.',
    description:
      'A mobile app that will send you notifications whenever a concert is playing in your area.\n\nFollow your favourite artists and venues, set how far you are willing to travel, and get one tidy alert when something good is on. Funding covers the ticketing-API licences and the first year of hosting.',
    category: 'music',
    neededFunding: 5000,
    creator: 1,
    createdDaysAgo: 18,
    closesInDays: 12,
  },
  {
    name: 'The Ultimate Tech Quiz',
    tagline: 'Ten fresh technical questions, every single day.',
    description:
      'A web app that will give users 10 new technical questions each day and track their progress in things like programming, cybersecurity, database architecture, and more!\n\nStreaks, spaced repetition and an honest progress chart. Funding pays for question writers and accessibility testing.',
    category: 'education',
    neededFunding: 10000,
    creator: 2,
    createdDaysAgo: 25,
    closesInDays: 20,
  },
  {
    name: "Roll 'Em Up",
    tagline: 'Tilt, roll and puzzle your way through 60 mazes.',
    description:
      "A game for Windows and macOS where players move a ball through a series of increasingly challenging mazes.\n\nHand-built levels, a calm soundtrack and full controller support. We're nearly there: funding covers the macOS port and console certification.",
    category: 'games',
    neededFunding: 800,
    creator: 3,
    createdDaysAgo: 30,
    closesInDays: 2,
  },
  {
    name: 'Seedbank Library',
    tagline: 'Borrow seeds like books. Return the harvest.',
    description:
      'A free seed library for the inner west: heirloom vegetables and natives you can borrow, grow and return as saved seed. Funding builds the cabinets, the catalogue and four community workshops.',
    category: 'community',
    neededFunding: 3500,
    creator: 4,
    createdDaysAgo: 9,
    closesInDays: 26,
  },
  {
    name: 'Pocket Synth',
    tagline: 'A credit-card sized synthesiser you can solder yourself.',
    description:
      'An open-hardware, eight-voice synth kit for absolute beginners. Every part through-hole, every step illustrated, every schematic published under an open licence.',
    category: 'tech',
    neededFunding: 12000,
    creator: 5,
    createdDaysAgo: 14,
    closesInDays: 31,
  },
  {
    name: 'Type Specimen Zine',
    tagline: 'A risograph love letter to open-source typefaces.',
    description:
      'Forty pages celebrating free fonts and the people who make them, printed on a two-colour risograph. Backers get the zine and a poster of their favourite face.',
    category: 'design',
    neededFunding: 1500,
    creator: 6,
    createdDaysAgo: 21,
    closesInDays: 1,
  },
  {
    name: 'Code Club Kits',
    tagline: 'Laptops and lesson plans for after-school code clubs.',
    description:
      'Refurbished laptops, offline lesson plans and volunteer training for three public-school code clubs. Every dollar goes to hardware and printing.',
    category: 'education',
    neededFunding: 8000,
    creator: 4,
    createdDaysAgo: 40,
    closesInDays: -3,
  },
  {
    name: 'Night Market Map',
    tagline: 'An offline-first map of every night market in town.',
    description:
      'Opening hours, stall lists, accessibility notes and step-free routes, all working offline. Funding covers field research and a year of map tiles.',
    category: 'tech',
    neededFunding: 2500,
    creator: 1,
    createdDaysAgo: 4,
    closesInDays: 41,
  },
];

export interface SeedPledge {
  /** 1-based indexes into seedProjects and seedUsers. */
  project: number;
  backer: number;
  amount: number;
  message?: string;
  daysAgo: number;
}

export const seedPledges: readonly SeedPledge[] = [
  {
    project: 1,
    backer: 2,
    amount: 250,
    message: 'I miss every gig. Take my money (well, my pledge).',
    daysAgo: 16,
  },
  { project: 1, backer: 3, amount: 100, daysAgo: 12 },
  { project: 1, backer: 4, amount: 500, message: 'Please add local jazz venues!', daysAgo: 7 },
  { project: 1, backer: 6, amount: 1200, daysAgo: 2 },
  { project: 2, backer: 1, amount: 50, message: 'Day one streak incoming.', daysAgo: 20 },
  { project: 2, backer: 3, amount: 2500, daysAgo: 15 },
  { project: 2, backer: 5, amount: 1000, message: 'Cybersecurity questions please.', daysAgo: 3 },
  { project: 3, backer: 1, amount: 300, daysAgo: 22 },
  { project: 3, backer: 2, amount: 250, message: 'Loved the demo level.', daysAgo: 10 },
  { project: 3, backer: 4, amount: 150, daysAgo: 4 },
  { project: 3, backer: 6, amount: 220, message: 'Controller support FTW', daysAgo: 1 },
  { project: 4, backer: 2, amount: 75, daysAgo: 6 },
  { project: 4, backer: 5, amount: 400, message: 'Saving tomato seeds for you.', daysAgo: 2 },
  { project: 5, backer: 1, amount: 1500, daysAgo: 11 },
  { project: 5, backer: 3, amount: 3000, message: 'Finally a kit I can build.', daysAgo: 5 },
  { project: 5, backer: 6, amount: 2400, daysAgo: 1 },
  { project: 6, backer: 1, amount: 40, daysAgo: 18 },
  { project: 6, backer: 4, amount: 60, message: 'Inter forever.', daysAgo: 9 },
  { project: 6, backer: 5, amount: 1000, daysAgo: 1 },
  { project: 7, backer: 1, amount: 4000, daysAgo: 30 },
  { project: 7, backer: 5, amount: 2000, message: 'Every kid should get to code.', daysAgo: 20 },
  { project: 8, backer: 3, amount: 150, daysAgo: 2 },
  { project: 8, backer: 6, amount: 90, message: 'Step-free routes are a great idea.', daysAgo: 1 },
];
