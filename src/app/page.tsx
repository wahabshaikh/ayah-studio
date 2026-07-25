import Link from "next/link";
import type { Metadata } from "next";
import { HeroPreview } from "@/components/hero-preview";
import { Logo } from "@/components/app-chrome";
import { RECITERS, TRANSLATIONS } from "@/lib/quran/catalog";

export const metadata: Metadata = {
  title: "Ayah Studio — Qur'an verse video studio",
  description:
    "Create branded, verified Qur'an videos with Arabic text, transliteration, and translation — export ready for TikTok, YouTube, and Instagram. Trusted sources, batch export, mobile-first.",
};

const STEPS = [
  {
    title: "Pick a verse",
    body: "A single ayah, a range, a whole surah, or a juz — with quick starts for the verses people share most.",
  },
  {
    title: "Choose language & voice",
    body: "Arabic script, a transliteration standard, one or more translations, and a verified human reciter.",
  },
  {
    title: "Apply your brand",
    body: "Fonts, colours, Islamic patterning, logo and watermark — saved as a kit you reuse every time.",
  },
  {
    title: "Export everywhere",
    body: "9:16, 16:9, 1:1 and 4:5, auto-named by surah, ayah and language. One video or a whole batch.",
  },
];

const FEATURES = [
  {
    title: "Trilingual by design",
    body: "Arabic, transliteration, and translation laid out together — the format most Qur'an tools treat as an afterthought.",
  },
  {
    title: "Verified sources",
    body: "Every translation and reciter is attributed on-screen and in the export bundle, automatically.",
  },
  {
    title: "Your brand, every time",
    body: "Save fonts, colours, patterns, logo and watermark as a reusable kit. Lock it so a volunteer can't overwrite it.",
  },
  {
    title: "Batch in one job",
    body: "One video per ayah across a surah, with per-item status, granular retry, and a single download-all bundle.",
  },
  {
    title: "Built for your phone",
    body: "A mobile-first step flow with bottom-sheet pickers and thumb-reachable actions — not a desktop tool squeezed small.",
  },
  {
    title: "Works offline",
    body: "Install it, and browse verses, edit drafts, and adjust brand kits with no connection. Renders queue until you're back.",
  },
];

const FAQ = [
  {
    q: "Is the Arabic recitation ever AI-generated?",
    a: "No. Every recitation comes from a verified human qari. AI narration, when used, is limited to translation audio only, requires an explicit consent confirmation, and is always disclosed on the video itself.",
  },
  {
    q: "Which translations do you support, and how do I know they're accurate?",
    a: `${TRANSLATIONS.length} verified translations across ${new Set(TRANSLATIONS.map((t) => t.language)).size} languages, sourced from the Tanzil Project via the Al Quran Cloud API. The translator is shown inline in the editor and written into every export. When a source is temporarily unreachable we fall back to a mirror of the same edition — never a substitute translation.`,
  },
  {
    q: "What can I export, and in what formats?",
    a: "Single videos or full batches, in TikTok/Reels/Shorts (9:16), YouTube (16:9), Instagram feed (1:1) and portrait (4:5), plus an SRT caption sidecar. Files are auto-named like 002_255_en_trilingual.mp4.",
  },
  {
    q: "Does this work offline?",
    a: "You can browse, edit and draft offline — verses and brand kits are cached on your device. Rendering needs the page open, since it happens in your browser.",
  },
  {
    q: "What does it cost?",
    a: "Nothing to run: rendering happens on your own device, and every Qur'an data source used is free with attribution. Accuracy features are never gated.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      <header className="flex items-center justify-between py-6">
        <div className="flex items-center gap-2.5">
          <Logo size={30} />
          <span className="font-display text-lg tracking-wide">Ayah Studio</span>
        </div>
        <nav aria-label="Primary">
          <Link
            href="/studio"
            className="tap inline-flex items-center rounded-xl bg-jade-500 px-4 font-semibold text-ink-950 transition-colors hover:bg-jade-400"
          >
            Start creating
          </Link>
        </nav>
      </header>

      <section className="grid items-center gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:py-20">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-jade-500/25 bg-jade-500/5 px-3 py-1 text-xs text-jade-300">
            <span className="h-1.5 w-1.5 rounded-full bg-jade-400" />
            Human reciters only · sources attributed automatically
          </p>
          <h1 className="font-display text-4xl leading-[1.08] text-balance sm:text-5xl lg:text-6xl">
            Every verse, in every language, on brand.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-mist-300">
            Generate translated, transliterated, narrated Qur&rsquo;an videos —
            branded, verified, and ready for TikTok, YouTube, and Instagram.
            Built for creators and educators who need accuracy and consistency,
            not just speed.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/studio"
              className="tap inline-flex items-center rounded-xl bg-jade-500 px-6 font-semibold text-ink-950 transition-colors hover:bg-jade-400"
            >
              Start your first video
            </Link>
            <Link
              href="/batch"
              className="tap inline-flex items-center rounded-xl border border-jade-500/25 px-6 text-mist-100 transition-colors hover:border-jade-500/50"
            >
              See batch export
            </Link>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6">
            <Stat value="114" label="surahs, 6,236 ayahs" />
            <Stat value={`${RECITERS.length}`} label="verified human qaris" />
            <Stat value={`${TRANSLATIONS.length}`} label="attributed translations" />
          </dl>
        </div>
        <HeroPreview />
      </section>

      <section className="border-t border-jade-500/10 py-16">
        <h2 className="font-display text-2xl sm:text-3xl">
          Most Muslims don&rsquo;t read Arabic fluently. Most Qur&rsquo;an video
          content doesn&rsquo;t account for that.
        </h2>
        <div className="mt-6 grid gap-6 text-mist-300 sm:grid-cols-3">
          <p>
            Roughly 80% of the world&rsquo;s ~1.9 billion Muslims don&rsquo;t
            speak or read Arabic fluently, so transliteration and translation
            aren&rsquo;t optional extras — they&rsquo;re how most people connect
            with the meaning.
          </p>
          <p>
            Yet verse-by-verse translation <em>and</em> transliteration together
            is rare outside a handful of legacy channels. Most apps show
            translation only; most video content shows Arabic with subtitles.
          </p>
          <p>
            Producing it today is manual: hand-typed transliteration, hand-timed
            audio, hand-branded exports in general-purpose editors. That&rsquo;s
            the bottleneck this removes.
          </p>
        </div>
      </section>

      <section className="border-t border-jade-500/10 py-16">
        <h2 className="mb-8 font-display text-2xl sm:text-3xl">How it works</h2>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="surface rounded-xl2 p-5"
            >
              <span className="font-display text-3xl text-jade-500/40">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-mist-400">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-jade-500/10 py-16">
        <h2 className="mb-8 font-display text-2xl sm:text-3xl">
          What makes it different
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="surface rounded-xl2 p-5">
              <h3 className="text-base font-semibold text-mist-100">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-mist-400">
                {feature.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-jade-500/10 py-16">
        <div className="surface rounded-xl2 p-8">
          <h2 className="font-display text-2xl">Trust comes first</h2>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-mist-200">
            We never use AI to generate the Arabic recitation. Every recitation
            comes from a verified human reciter. AI narration, when used, is
            limited to translation audio and always disclosed — on the video, not
            buried in a description.
          </p>
          <ul className="mt-6 grid gap-4 text-sm text-mist-400 sm:grid-cols-3">
            <li>
              <strong className="block text-mist-100">Attribution is automatic</strong>
              The translator, transliteration standard and reciter are written
              into every frame and every export bundle.
            </li>
            <li>
              <strong className="block text-mist-100">Fallbacks stay faithful</strong>
              A backup mirror is only ever used when it carries the same edition
              and translator — never a silent substitution.
            </li>
            <li>
              <strong className="block text-mist-100">Consent is enforced</strong>
              Custom or AI narration is blocked from export until you confirm you
              own the voice or have the owner&rsquo;s permission.
            </li>
          </ul>
        </div>
      </section>

      <section className="border-t border-jade-500/10 py-16">
        <h2 className="mb-8 font-display text-2xl sm:text-3xl">
          Frequently asked
        </h2>
        <div className="space-y-3">
          {FAQ.map((entry) => (
            <details
              key={entry.q}
              className="surface group rounded-xl2 px-5 py-4"
            >
              <summary className="cursor-pointer list-none text-base font-medium marker:hidden">
                <span className="flex items-start justify-between gap-4">
                  {entry.q}
                  <span
                    aria-hidden
                    className="mt-1 shrink-0 text-jade-400 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mist-400">
                {entry.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="border-t border-jade-500/10 py-16 text-center">
        <h2 className="font-display text-3xl">
          From ayah to export, without the busywork.
        </h2>
        <Link
          href="/studio"
          className="tap mt-6 inline-flex items-center rounded-xl bg-jade-500 px-8 font-semibold text-ink-950 transition-colors hover:bg-jade-400"
        >
          Create a free video
        </Link>
      </section>

      <footer className="border-t border-jade-500/10 py-10 text-sm text-mist-500">
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <div className="min-w-60 flex-1">
            <div className="flex items-center gap-2">
              <Logo size={22} />
              <span className="font-display text-base">Ayah Studio</span>
            </div>
            <p className="mt-3 max-w-md leading-relaxed">
              Qur&rsquo;an text and translations from the{" "}
              <a
                href="https://tanzil.net"
                className="underline underline-offset-4 hover:text-mist-100"
              >
                Tanzil Project
              </a>{" "}
              via the{" "}
              <a
                href="https://alquran.cloud/api"
                className="underline underline-offset-4 hover:text-mist-100"
              >
                Al Quran Cloud API
              </a>
              , with{" "}
              <a
                href="https://github.com/fawazahmed0/quran-api"
                className="underline underline-offset-4 hover:text-mist-100"
              >
                fawazahmed0/quran-api
              </a>{" "}
              as a fallback mirror. Recitation audio from{" "}
              <a
                href="https://everyayah.com"
                className="underline underline-offset-4 hover:text-mist-100"
              >
                EveryAyah
              </a>
              . The Arabic text must not be altered; attribution is required by
              each source&rsquo;s terms.
            </p>
          </div>
          <nav aria-label="Footer" className="flex gap-8">
            <ul className="space-y-2">
              <li>
                <Link href="/studio" className="hover:text-mist-100">
                  Studio
                </Link>
              </li>
              <li>
                <Link href="/batch" className="hover:text-mist-100">
                  Batch export
                </Link>
              </li>
              <li>
                <Link href="/kits" className="hover:text-mist-100">
                  Brand kits
                </Link>
              </li>
            </ul>
            <ul className="space-y-2">
              <li>
                <Link href="/help" className="hover:text-mist-100">
                  Help centre
                </Link>
              </li>
              <li>
                <Link href="/help#sourcing" className="hover:text-mist-100">
                  Sourcing policy
                </Link>
              </li>
              <li>
                <Link href="/help#ai-voice" className="hover:text-mist-100">
                  AI voice policy
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="block font-display text-3xl text-mist-100">{value}</span>
        <span className="mt-1 block text-xs leading-tight text-mist-500">
          {label}
        </span>
      </dd>
    </div>
  );
}
