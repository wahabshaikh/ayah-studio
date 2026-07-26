import type { Metadata } from "next";
import Link from "next/link";
import {
  NARRATORS,
  RECITATION_STYLE_LABEL,
  RECITERS,
  TAFSIRS,
  TRANSLATIONS,
  TRANSLATION_LANGUAGES,
  TRANSLITERATIONS,
} from "@/lib/quran/catalog";
import {
  DISPUTED_VERSES,
  REVIEW_INTERVAL_MONTHS,
  reviewLabel,
} from "@/lib/quran/review";

export const metadata: Metadata = {
  title: "Help centre",
  description:
    "Sourcing and attribution FAQs, the AI-voice policy, export troubleshooting, and supported reciters and translations.",
};

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-3xl">Help centre</h1>
      <p className="mt-2 text-mist-400">
        Sourcing, the AI-voice policy, and what to do when an export goes wrong.
      </p>

      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2">
        {[
          ["sourcing", "Sourcing & attribution"],
          ["ai-voice", "AI voice policy"],
          ["exports", "Export troubleshooting"],
          ["review", "How source review works"],
          ["catalogue", "Reciters & translations"],
          ["offline", "Offline & installing"],
        ].map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="tap inline-flex items-center rounded-full border border-jade-500/20 px-3.5 text-sm text-mist-300 hover:border-jade-500/50"
          >
            {label}
          </a>
        ))}
      </nav>

      <Section id="sourcing" title="Sourcing & attribution">
        <p>
          Arabic text, transliteration and translations come from the Tanzil
          Project, served through the Al Quran Cloud API. When that source is
          unreachable, the app falls back to the fawazahmed0 mirror — but only
          for editions where the mirror carries the <em>same</em> translator.
          Where no faithful mirror exists (Saheeh International, for example),
          the app reports the source as unavailable rather than quietly swapping
          in a different translation.
        </p>
        <p>
          Attribution is not optional and not a setting. The translator,
          transliteration standard and reciter are drawn into every frame, and
          batch downloads include an <code>ATTRIBUTION.txt</code> manifest. The
          Arabic text is never altered.
        </p>
      </Section>

      <Section id="ai-voice" title="AI voice policy">
        <p>
          The Arabic recitation is always a recording of a verified human qari.
          There is no code path in this app that generates Arabic recitation.
        </p>
        <p>
          Spoken translation is a separate audio track that plays after each
          ayah&rsquo;s recitation, never over it. If you mark that narration as
          AI-generated, two things happen: the export is blocked until you
          confirm you own the voice or have the owner&rsquo;s permission, and a
          disclosure line is drawn onto the video itself.
        </p>
      </Section>

      <Section id="exports" title="Export troubleshooting">
        <Faq
          q="The export button does nothing / my browser can't render"
          a="In-app rendering needs MediaRecorder and canvas capture. Chrome and Edge on desktop and Android support it; Safari's support varies by version. The app detects this and tells you before you try."
        />
        <Faq
          q="Export is taking as long as the video"
          a="That's expected. Recording happens in real time in your browser, which is why it needs no server and costs nothing to run. Keep the tab visible — background tabs are throttled and will produce a stuttering result."
        />
        <Faq
          q="Recitation audio is missing for some ayahs"
          a="Not every reciter's library covers every verse at every bitrate. The app flags the affected ayahs and estimates their timing so the render still completes. Switching reciter usually resolves it."
        />
        <Faq
          q="A batch item failed"
          a="Failures are isolated — the rest of the batch keeps going. Tap the failed tile to retry just that item, or use “Retry failed” to re-run all of them. The download bundle separates successes from failures."
        />
      </Section>

      <Section id="review" title="How source review works">
        <p>
          Every text source in the app carries a review record: who signed it
          off, when, and when it falls due again. Re-review is every{" "}
          {REVIEW_INTERVAL_MONTHS} months, and also whenever an accuracy report
          comes in about a source.
        </p>
        <ul className="space-y-2">
          <li>
            <strong className="text-mist-100">Verified</strong> — checked against
            the vetted source list and cleared for default selection.
          </li>
          <li>
            <strong className="text-mist-100">Awaiting review</strong> — usable,
            but never pre-selected for you. Usually because the upstream edition
            ships without a named translator, so attribution can&rsquo;t be
            stated exactly.
          </li>
          <li>
            <strong className="text-mist-100">Contested</strong> — a respected
            edition with a known caveat, shown with the caveat stated rather than
            quietly dropped.
          </li>
        </ul>
        <p>
          For verses where respected translations genuinely disagree, the editor
          says so on the Text step and offers to add a second translation, rather
          than picking a reading on your behalf. {DISPUTED_VERSES.length} verses
          are currently flagged this way.
        </p>
        <p>
          Tafsir is treated as commentary, never scripture: it is drawn in a
          separate labelled block, credited by name, and truncated to a short
          footnote.
        </p>
      </Section>

      <Section id="catalogue" title="Reciters & translations">
        <h3 className="mt-4 mb-2 font-semibold text-mist-100">
          Reciters ({RECITERS.length} human qaris)
        </h3>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {RECITERS.map((reciter) => (
            <li key={reciter.id} className="text-sm text-mist-400">
              {reciter.name}
              {reciter.arabicName ? (
                <span className="ml-2 text-mist-500">{reciter.arabicName}</span>
              ) : null}
              {reciter.style ? (
                <span className="ml-2 text-mist-500">
                  ({RECITATION_STYLE_LABEL[reciter.style]})
                </span>
              ) : null}
            </li>
          ))}
        </ul>

        <h3 className="mt-6 mb-2 font-semibold text-mist-100">
          Translation narration ({NARRATORS.length} human voices)
        </h3>
        <ul className="space-y-1.5">
          {NARRATORS.map((narrator) => (
            <li key={narrator.id} className="text-sm text-mist-400">
              {narrator.name}
              {narrator.accent ? ` — ${narrator.accent}` : null}
            </li>
          ))}
        </ul>

        <h3 className="mt-6 mb-2 font-semibold text-mist-100">
          Translations ({TRANSLATIONS.length} across{" "}
          {TRANSLATION_LANGUAGES.length} languages)
        </h3>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {TRANSLATIONS.map((translation) => (
            <li key={translation.id} className="text-sm text-mist-400">
              {translation.languageLabel} —{" "}
              {translation.translator ?? translation.name}
              {translation.review.status !== "verified" ? (
                <span className="ml-2 text-warn-500">
                  ({reviewLabel(translation).toLowerCase()})
                </span>
              ) : null}
            </li>
          ))}
        </ul>

        <h3 className="mt-6 mb-2 font-semibold text-mist-100">
          Tafsir editions ({TAFSIRS.length})
        </h3>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {TAFSIRS.map((entry) => (
            <li key={entry.id} className="text-sm text-mist-400">
              {entry.languageLabel} — {entry.name}
            </li>
          ))}
        </ul>

        <h3 className="mt-6 mb-2 font-semibold text-mist-100">
          Transliteration standards ({TRANSLITERATIONS.length})
        </h3>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {TRANSLITERATIONS.map((entry) => (
            <li key={entry.id} className="text-sm text-mist-400">
              {entry.name} — {entry.translator}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="offline" title="Offline & installing">
        <p>
          Install the app from your browser&rsquo;s menu (or the prompt shown
          after your first export) to get a home-screen icon and faster reloads.
          Verses you&rsquo;ve loaded, your projects and your brand kits are
          cached on-device, so you can browse and edit with no connection.
        </p>
        <p>
          On iOS, Safari can evict cached data after a period of inactivity, and
          web push requires iOS 16.4+ with the app installed. The app treats a
          cache miss as normal and re-fetches when you&rsquo;re back online.
        </p>
      </Section>

      <p className="mt-10 text-sm text-mist-500">
        Something wrong with a translation, attribution or reciter credit? That
        is the highest-priority category of report.{" "}
        <Link href="/studio" className="text-jade-300 underline underline-offset-4">
          Back to the Studio
        </Link>
      </p>
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mt-10 scroll-mt-20">
      <h2 className="font-display text-xl text-mist-100">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-mist-400">
        {children}
      </div>
    </section>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <details className="surface rounded-xl px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-mist-100">
        {q}
      </summary>
      <p className="mt-2 text-sm text-mist-400">{a}</p>
    </details>
  );
}
