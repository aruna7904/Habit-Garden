import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// ─── Plant catalog (20 plants) ────────────────────────────────────────────────
const plants = [
  {
    slug: "daisy",
    name: "Daisy",
    emoji: "🌼",
    description: "A cheerful little flower that greets every morning with joy.",
    xpThreshold: 0,
    category: "Flower",
    sortOrder: 1,
  },
  {
    slug: "sunflower",
    name: "Sunflower",
    emoji: "🌻",
    description: "Always turns toward the light — just like your good habits.",
    xpThreshold: 50,
    category: "Flower",
    sortOrder: 2,
  },
  {
    slug: "rose",
    name: "Rose",
    emoji: "🌹",
    description: "Classic and beautiful. Worth every bit of effort.",
    xpThreshold: 100,
    category: "Flower",
    sortOrder: 3,
  },
  {
    slug: "tulip",
    name: "Tulip",
    emoji: "🌷",
    description: "Elegant and vibrant, tulips reward steady dedication.",
    xpThreshold: 150,
    category: "Flower",
    sortOrder: 4,
  },
  {
    slug: "cherry-blossom",
    name: "Cherry Blossom",
    emoji: "🌸",
    description: "Fleeting beauty that reminds you to treasure every day.",
    xpThreshold: 200,
    category: "Tree",
    sortOrder: 5,
  },
  {
    slug: "herb-mint",
    name: "Mint",
    emoji: "🌿",
    description: "Fresh and invigorating — just like your healthy routines.",
    xpThreshold: 250,
    category: "Herb",
    sortOrder: 6,
  },
  {
    slug: "cactus",
    name: "Cactus",
    emoji: "🌵",
    description: "Tough and resilient, thriving even when conditions are hard.",
    xpThreshold: 300,
    category: "Succulent",
    sortOrder: 7,
  },
  {
    slug: "bamboo",
    name: "Bamboo",
    emoji: "🎋",
    description: "Grows straight and strong — the symbol of persistence.",
    xpThreshold: 400,
    category: "Tree",
    sortOrder: 8,
  },
  {
    slug: "mushroom",
    name: "Mushroom",
    emoji: "🍄",
    description: "Mysterious and magical, appearing after consistent effort.",
    xpThreshold: 500,
    category: "Fungi",
    sortOrder: 9,
  },
  {
    slug: "fern",
    name: "Fern",
    emoji: "🌱",
    description: "Ancient and reliable, ferns have thrived for millions of years.",
    xpThreshold: 600,
    category: "Herb",
    sortOrder: 10,
  },
  {
    slug: "palm-tree",
    name: "Palm Tree",
    emoji: "🌴",
    description: "Stands tall and swaying — a testament to flexible strength.",
    xpThreshold: 700,
    category: "Tree",
    sortOrder: 11,
  },
  {
    slug: "maple-tree",
    name: "Maple Tree",
    emoji: "🍁",
    description: "Blazes with colour in autumn — beauty earned through seasons.",
    xpThreshold: 800,
    category: "Tree",
    sortOrder: 12,
  },
  {
    slug: "lotus",
    name: "Lotus",
    emoji: "🪷",
    description: "Rises pure from the mud — the perfect symbol of growth.",
    xpThreshold: 900,
    category: "Flower",
    sortOrder: 13,
  },
  {
    slug: "four-leaf-clover",
    name: "Lucky Clover",
    emoji: "🍀",
    description: "Rare and fortunate — a reward for the truly consistent.",
    xpThreshold: 1000,
    category: "Herb",
    sortOrder: 14,
  },
  {
    slug: "bonsai",
    name: "Bonsai",
    emoji: "🎍",
    description: "Shaped by patient, daily care — the art of small habits.",
    xpThreshold: 1200,
    category: "Tree",
    sortOrder: 15,
  },
  {
    slug: "lavender",
    name: "Lavender",
    emoji: "💜",
    description: "Calming and serene — a reward for mindful practice.",
    xpThreshold: 1400,
    category: "Flower",
    sortOrder: 16,
  },
  {
    slug: "oak-tree",
    name: "Oak Tree",
    emoji: "🌳",
    description: "Mighty and enduring — your habits have roots that run deep.",
    xpThreshold: 1600,
    category: "Tree",
    sortOrder: 17,
  },
  {
    slug: "rainbow-flower",
    name: "Rainbow Flower",
    emoji: "🌈",
    description: "A spectrum of colour for those who have truly blossomed.",
    xpThreshold: 2000,
    category: "Flower",
    sortOrder: 18,
  },
  {
    slug: "crystal-plant",
    name: "Crystal Plant",
    emoji: "💎",
    description: "Forged under pressure — only the most dedicated gardeners unlock this.",
    xpThreshold: 2500,
    category: "Rare",
    sortOrder: 19,
  },
  {
    slug: "golden-tree",
    name: "Golden Tree",
    emoji: "✨",
    description: "The rarest of all. A living testament to your legendary consistency.",
    xpThreshold: 3000,
    category: "Rare",
    sortOrder: 20,
  },
];

// ─── Achievement catalog (10 achievements) ───────────────────────────────────
const achievements = [
  {
    slug: "first-seed",
    name: "First Seed",
    description: "You planted your very first habit.",
    icon: "🌱",
    condition: "Complete your first habit",
  },
  {
    slug: "green-beginner",
    name: "Green Beginner",
    description: "Five habits down — you're finding your rhythm.",
    icon: "🌿",
    condition: "Complete 5 habits total",
  },
  {
    slug: "streak-week",
    name: "Growing Strong",
    description: "Seven days straight. Your garden is flourishing.",
    icon: "🔥",
    condition: "Maintain a 7-day streak on any habit",
  },
  {
    slug: "garden-lover",
    name: "Garden Lover",
    description: "Five plants unlocked — your garden is coming alive.",
    icon: "🏡",
    condition: "Unlock 5 plants in your garden",
  },
  {
    slug: "streak-month",
    name: "Consistency Champion",
    description: "30 consecutive days. You are unstoppable.",
    icon: "🏆",
    condition: "Maintain a 30-day streak on any habit",
  },
  {
    slug: "century-xp",
    name: "Century Club",
    description: "100 XP earned — you're levelling up fast.",
    icon: "💯",
    condition: "Reach 100 total XP",
  },
  {
    slug: "level-5",
    name: "Rising Gardener",
    description: "Level 5 reached. Your dedication is undeniable.",
    icon: "⭐",
    condition: "Reach Level 5",
  },
  {
    slug: "all-daily",
    name: "Perfect Day",
    description: "100% completion in a single day. Flawless.",
    icon: "✨",
    condition: "Complete 100% of your habits in one day",
  },
  {
    slug: "habit-10",
    name: "Habit Builder",
    description: "Ten habits created — you're building a whole lifestyle.",
    icon: "📋",
    condition: "Create 10 habits",
  },
  {
    slug: "mature-plant",
    name: "Full Bloom",
    description: "A plant has reached maturity. Your garden is thriving.",
    icon: "🌸",
    condition: "Grow any plant to the Mature stage",
  },
];

// ─── Streak milestone bonus markers ──────────────────────────────────────────
// These are NOT display achievements — they act as one-time-claim flags
// for the +50 XP streak bonus (GAM-03). Filtered out of the public
// achievements list by their "streak-milestone-" slug prefix.

const streakMilestones = [7, 14, 30, 60, 100].map((n) => ({
  slug: `streak-milestone-${n}`,
  name: `${n}-Day Streak Bonus`,
  description: `Internal marker: ${n}-day streak XP bonus claimed.`,
  icon: "🔥",
  condition: `Maintain a ${n}-day streak`,
}));

async function main() {
  console.log("🌱 Seeding database...\n");

  // ── Seed Plants ──────────────────────────────────────────────────────────────
  console.log("🌼 Upserting plants...");
  let plantCount = 0;
  for (const plant of plants) {
    await prisma.plant.upsert({
      where: { slug: plant.slug },
      update: {
        name: plant.name,
        emoji: plant.emoji,
        description: plant.description,
        xpThreshold: plant.xpThreshold,
        category: plant.category,
        sortOrder: plant.sortOrder,
      },
      create: plant,
    });
    plantCount++;
    process.stdout.write(`  ✓ ${plant.emoji}  ${plant.name.padEnd(20)} (unlock at ${plant.xpThreshold} XP)\n`);
  }

  // ── Seed Achievements ────────────────────────────────────────────────────────
  console.log("\n🏆 Upserting achievements...");
  let achCount = 0;
  for (const ach of [...achievements, ...streakMilestones]) {
    await prisma.achievement.upsert({
      where: { slug: ach.slug },
      update: {
        name: ach.name,
        description: ach.description,
        icon: ach.icon,
        condition: ach.condition,
      },
      create: ach,
    });
    achCount++;
    process.stdout.write(`  ✓ ${ach.icon}  ${ach.name.padEnd(25)} — ${ach.condition}\n`);
  }

  // ── Summary ──────────────────────────────────────────────────────────────────
  console.log(`\n✅ Seed complete!`);
  console.log(`   Plants upserted:       ${plantCount}`);
  console.log(`   Achievements upserted: ${achCount}`);

  // ── Verification counts ──────────────────────────────────────────────────────
  const [dbPlants, dbAch] = await Promise.all([
    prisma.plant.count(),
    prisma.achievement.count(),
  ]);
  console.log(`\n📊 Database verification:`);
  console.log(`   Plant rows:       ${dbPlants}`);
  console.log(`   Achievement rows: ${dbAch}`);

  if (dbPlants !== 20 || dbAch !== 15) {
    throw new Error(
      `Expected 20 plants and 15 achievements, got ${dbPlants} and ${dbAch}`
    );
  }
  console.log(`\n🎉 All counts match — seed successful!`);
}

main()
  .catch((e) => {
    console.error("\n❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
