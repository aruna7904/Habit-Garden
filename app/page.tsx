import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Habit Garden — Grow Your Best Self",
  description:
    "A gamified habit tracker where every completed habit grows a real plant in your virtual garden. Build streaks, earn XP, unlock plants, and become consistent.",
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-garden-50 overflow-x-hidden">
      {/* ── Navbar ──────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-sm border-b border-garden-100">
        <div className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌱</span>
            <span className="text-xl font-bold text-garden-800">Habit Garden</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-garden-700 font-medium hover:text-garden-900 transition-colors text-sm"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="px-5 py-2.5 bg-garden-500 hover:bg-garden-600 text-white font-medium rounded-xl text-sm transition-colors shadow-sm shadow-garden-200"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative px-6 py-24 max-w-5xl mx-auto text-center">
        {/* Background blobs */}
        <div className="absolute top-10 left-1/4 w-72 h-72 bg-garden-200/40 rounded-full blur-3xl pointer-events-none" aria-hidden />
        <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-cream-100/60 rounded-full blur-3xl pointer-events-none" aria-hidden />

        <div className="relative">
          <div className="inline-flex items-center gap-2 bg-garden-100 text-garden-700 text-sm font-semibold px-4 py-1.5 rounded-full mb-6 border border-garden-200">
            <span>🌿</span> Build habits that actually stick
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold text-garden-900 mb-6 leading-tight">
            Build Habits.<br />
            <span className="text-garden-500">Grow Your Garden.</span>
          </h1>
          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            Every habit you complete plants a seed. Watch it sprout, grow, and
            bloom into a beautiful virtual garden — your real-world consistency
            made visible.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-8 py-4 bg-garden-500 hover:bg-garden-600 text-white font-bold rounded-2xl text-lg transition-colors shadow-lg shadow-garden-200"
            >
              🌱 Plant Your First Seed
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-4 border-2 border-garden-300 text-garden-700 hover:bg-garden-100 font-semibold rounded-2xl text-lg transition-colors"
            >
              Log In
            </Link>
          </div>
        </div>
      </section>

      {/* ── Garden preview strip ─────────────────────────────────────────── */}
      <section className="px-6 py-8 max-w-5xl mx-auto">
        <div className="bg-gradient-to-br from-garden-100 via-garden-50 to-cream-50 rounded-3xl border border-garden-200 p-8 text-center shadow-sm">
          <p className="text-sm font-semibold text-garden-600 mb-4 uppercase tracking-wide">
            Your garden grows with every habit ✨
          </p>
          <div className="flex items-end justify-center gap-4 flex-wrap">
            {gardenPlants.map((plant, i) => (
              <div key={plant.emoji} className="flex flex-col items-center gap-1" style={{ animationDelay: `${i * 0.1}s` }}>
                <span
                  className="text-5xl sm:text-6xl"
                  style={{ transform: `scale(${plant.scale})`, display: "inline-block" }}
                >
                  {plant.emoji}
                </span>
                <span className="text-xs text-garden-600 font-medium">{plant.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────────── */}
      <section className="px-6 py-20 max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-garden-900 mb-4">
            Everything you need to build lasting habits
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            Habit Garden combines proven habit-building science with the joy of watching something grow.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="bg-white rounded-2xl p-6 border border-garden-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-200"
            >
              <div className="w-12 h-12 bg-garden-50 rounded-xl flex items-center justify-center text-2xl mb-4 border border-garden-100">
                {feature.emoji}
              </div>
              <h3 className="text-base font-bold text-garden-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section className="px-6 py-20 bg-white border-y border-garden-100">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-garden-900 mb-4">
              How it works
            </h2>
            <p className="text-gray-500">Three simple steps to a thriving garden.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {steps.map((step, i) => (
              <div key={step.title} className="relative text-center">
                {/* Connector line */}
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-10 left-[calc(50%+40px)] right-[calc(-50%+40px)] h-0.5 bg-garden-200" aria-hidden />
                )}
                <div className="w-20 h-20 bg-garden-50 border-2 border-garden-200 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-5 shadow-sm">
                  {step.emoji}
                </div>
                <div className="inline-flex items-center justify-center w-6 h-6 bg-garden-500 text-white text-xs font-bold rounded-full mb-3">
                  {i + 1}
                </div>
                <h3 className="font-bold text-garden-900 mb-2">{step.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── XP & Gamification callout ────────────────────────────────────── */}
      <section className="px-6 py-20 max-w-5xl mx-auto">
        <div className="bg-gradient-to-br from-garden-500 to-garden-700 rounded-3xl p-10 text-white text-center shadow-xl shadow-garden-200">
          <div className="text-5xl mb-4">🎮</div>
          <h2 className="text-3xl font-extrabold mb-4">Habit-building, gamified</h2>
          <p className="text-garden-100 mb-8 max-w-lg mx-auto text-lg">
            Earn XP, level up, build streaks, and unlock 20 unique plants — from a humble
            Daisy at Level 0 all the way to the legendary Golden Tree at 3000 XP.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            {gamStats.map((stat) => (
              <div key={stat.label} className="bg-white/15 backdrop-blur-sm rounded-2xl p-4">
                <p className="text-3xl font-extrabold">{stat.value}</p>
                <p className="text-sm text-garden-100 font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-8 py-4 bg-white text-garden-700 font-bold rounded-2xl text-lg hover:bg-garden-50 transition-colors shadow-sm"
          >
            Start Earning XP 🌟
          </Link>
        </div>
      </section>

      {/* ── Achievements showcase ────────────────────────────────────────── */}
      <section className="px-6 py-20 bg-white border-y border-garden-100">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-extrabold text-garden-900 mb-4">
            Earn achievements along the way
          </h2>
          <p className="text-gray-500 mb-10">
            10 unique badges reward your milestones — from your first habit to legendary 30-day streaks.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {achievements.map((a) => (
              <div
                key={a.name}
                className="flex items-center gap-2.5 bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-200 rounded-2xl px-4 py-2.5 shadow-sm"
              >
                <span className="text-xl">{a.icon}</span>
                <div className="text-left">
                  <p className="text-sm font-bold text-gray-800">{a.name}</p>
                  <p className="text-[11px] text-gray-500">{a.hint}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────────────────────────────── */}
      <section className="px-6 py-24 text-center max-w-3xl mx-auto">
        <div className="text-6xl mb-6">🌻</div>
        <h2 className="text-4xl font-extrabold text-garden-900 mb-4">
          Ready to grow?
        </h2>
        <p className="text-xl text-gray-500 mb-10">
          Join thousands of gardeners building better habits — one day at a time.
        </p>
        <Link
          href="/register"
          className="inline-flex items-center gap-2 px-10 py-5 bg-garden-500 hover:bg-garden-600 text-white font-extrabold rounded-2xl text-xl transition-colors shadow-xl shadow-garden-200"
        >
          🌱 Get Started — It&apos;s Free
        </Link>
        <p className="text-sm text-gray-400 mt-4">No credit card required · Takes 30 seconds</p>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-garden-200 py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-400">
          <div className="flex items-center gap-2 font-semibold text-garden-700">
            <span>🌱</span> Habit Garden
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login"    className="hover:text-garden-600 transition-colors">Log In</Link>
            <Link href="/register" className="hover:text-garden-600 transition-colors">Register</Link>
          </div>
          <p>Built with Next.js · TypeScript · PostgreSQL</p>
        </div>
      </footer>
    </div>
  );
}

// ─── Data ────────────────────────────────────────────────────────────────────

const gardenPlants = [
  { emoji: "🌱", label: "Seed",   scale: 0.8  },
  { emoji: "🌼", label: "Sprout", scale: 1.0  },
  { emoji: "🌻", label: "Young",  scale: 1.15 },
  { emoji: "🌸", label: "Mature", scale: 1.3  },
  { emoji: "🌳", label: "Expert", scale: 1.5  },
  { emoji: "✨", label: "Legend", scale: 1.6  },
];

const features = [
  {
    emoji: "✅",
    title: "Daily Habit Tracking",
    description:
      "Create habits with custom categories, frequencies, and daily goals. One tap to mark them done — streaks build themselves.",
  },
  {
    emoji: "🌿",
    title: "Virtual Garden",
    description:
      "Watch 20 unique plants go from seed to full bloom as your XP grows. Your garden is a living record of your consistency.",
  },
  {
    emoji: "🔥",
    title: "Streak System",
    description:
      "Consecutive-day streaks keep you accountable. Milestone bonuses reward every 7, 14, 30, 60, and 100-day streak.",
  },
  {
    emoji: "📊",
    title: "Progress Analytics",
    description:
      "Weekly bar charts and a 30-day heatmap reveal your patterns. See which days are your strongest and build on them.",
  },
  {
    emoji: "🏆",
    title: "Achievements",
    description:
      "10 unique badges reward your milestones — from completing your first habit to growing a plant to full maturity.",
  },
  {
    emoji: "⭐",
    title: "XP & Levels",
    description:
      "Every completion earns 10 XP. Bonuses for perfect days and streaks. Level up and unlock rarer plant species.",
  },
];

const steps = [
  {
    emoji: "✏️",
    title: "Create your habits",
    description:
      "Name your habit, pick a category and frequency. Start with just one — small seeds grow into mighty trees.",
  },
  {
    emoji: "✅",
    title: "Complete them daily",
    description:
      "Tap to mark habits done each day. Every completion earns XP and feeds your garden in real time.",
  },
  {
    emoji: "🌸",
    title: "Watch your garden bloom",
    description:
      "Seeds sprout, plants grow, and rare species unlock as your XP climbs. Your garden reflects your real effort.",
  },
];

const gamStats = [
  { value: "20",   label: "Unique plants" },
  { value: "10",   label: "Achievements" },
  { value: "10",   label: "XP per habit" },
  { value: "∞",   label: "Streak days" },
];

const achievements = [
  { icon: "🌱", name: "First Seed",           hint: "Complete your first habit" },
  { icon: "🌿", name: "Green Beginner",        hint: "Complete 5 habits" },
  { icon: "🔥", name: "Growing Strong",        hint: "7-day streak" },
  { icon: "🏡", name: "Garden Lover",          hint: "Unlock 5 plants" },
  { icon: "🏆", name: "Consistency Champion",  hint: "30-day streak" },
  { icon: "💯", name: "Century Club",          hint: "Reach 100 XP" },
  { icon: "⭐", name: "Rising Gardener",       hint: "Reach Level 5" },
  { icon: "✨", name: "Perfect Day",           hint: "100% habits in one day" },
  { icon: "📋", name: "Habit Builder",         hint: "Create 10 habits" },
  { icon: "🌸", name: "Full Bloom",            hint: "Grow a plant to Mature" },
];
