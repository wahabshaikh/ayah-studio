"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { allEvents, clearEvents } from "@/lib/analytics";
import { summarise, type Insights } from "@/lib/analytics-summary";
import { SURAHS, TOTAL_AYAHS } from "@/lib/quran/catalog";
import { Button, Card, ErrorNotice, SectionTitle } from "@/components/ui";

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insights | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [nonce, setNonce] = useState(0);

  // Read on mount and whenever `reload` bumps the nonce. The event log is an
  // external store, so it is pulled in an effect rather than during render.
  useEffect(() => {
    let cancelled = false;
    allEvents().then((events) => {
      if (!cancelled) setInsights(summarise(events));
    });
    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  if (!insights) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="skeleton h-40 rounded-2xl" />
      </div>
    );
  }

  const empty = insights.totalExports === 0;
  const coverage = (insights.totalAyahsCovered / TOTAL_AYAHS) * 100;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-display text-3xl">Insights</h1>
      <p className="mt-2 text-sm text-mist-400">
        What you&rsquo;ve published, which verses travel furthest, and how many
        languages you reach.
      </p>

      <div className="mt-4">
        <ErrorNotice
          tone="info"
          title="These numbers never leave this device"
          message="Ayah Studio records what you export in your browser's local storage so it can show you this page. Nothing is uploaded, and no analytics vendor is involved. Clearing your browser data clears this."
        />
      </div>

      {empty ? (
        <Card className="mt-6">
          <SectionTitle>Nothing exported yet</SectionTitle>
          <p className="text-sm text-mist-400">
            Once you export your first video this page fills in — weekly output,
            your most-used verses, and your language reach.
          </p>
          <Link
            href="/studio"
            className="tap mt-3 inline-flex items-center rounded-xl bg-jade-500 px-4 text-sm font-semibold text-ink-950 hover:bg-jade-400"
          >
            Create your first video
          </Link>
        </Card>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat value={insights.totalExports} label="videos exported" />
            <Stat value={insights.versesCovered} label="distinct verses" />
            <Stat value={insights.languages.length} label="languages reached" />
            <Stat
              value={
                insights.batchCompletionRate === null
                  ? "—"
                  : `${Math.round(insights.batchCompletionRate * 100)}%`
              }
              label="batches completed"
            />
          </div>

          <Card className="mt-4">
            <SectionTitle
              hint={`${insights.totalAyahsCovered.toLocaleString()} of ${TOTAL_AYAHS.toLocaleString()} ayahs`}
            >
              Qur&rsquo;an coverage
            </SectionTitle>
            <div className="h-2 w-full overflow-hidden rounded-full bg-ink-800">
              <div
                className="h-full rounded-full bg-jade-500"
                style={{ width: `${Math.min(100, coverage)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-mist-500">
              {coverage < 0.1 ? "Under 0.1" : coverage.toFixed(1)}% of the
              Qur&rsquo;an covered by your exports so far. Counts every ayah in
              every export, so re-exports count again.
            </p>
          </Card>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Card>
              <SectionTitle>Most exported verses</SectionTitle>
              {insights.topVerses.length ? (
                <ul className="space-y-2">
                  {insights.topVerses.map((entry) => (
                    <li
                      key={entry.ref}
                      className="flex items-baseline justify-between gap-3 text-sm"
                    >
                      <span className="text-mist-200">
                        {entry.ref}
                        <span className="ml-2 text-xs text-mist-500">
                          {surahNameFor(entry.ref)}
                        </span>
                      </span>
                      <span className="text-mist-500">{entry.count}×</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-mist-500">No exports yet.</p>
              )}
            </Card>

            <Card>
              <SectionTitle hint="by export count">Language reach</SectionTitle>
              {insights.topLanguages.length ? (
                <ul className="space-y-2">
                  {insights.topLanguages.map((entry) => (
                    <li key={entry.language}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="text-mist-200 uppercase">
                          {entry.language}
                        </span>
                        <span className="text-mist-500">{entry.count}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-800">
                        <div
                          className="h-full rounded-full bg-jade-500/70"
                          style={{
                            width: `${(entry.count / insights.topLanguages[0].count) * 100}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-mist-500">No exports yet.</p>
              )}
            </Card>
          </div>

          <Card className="mt-4">
            <SectionTitle hint="exports per week">Weekly output</SectionTitle>
            {insights.weekly.length ? (
              <div className="flex items-end gap-1.5 overflow-x-auto pb-1">
                {insights.weekly.map((entry) => {
                  const peak = Math.max(
                    ...insights.weekly.map((w) => w.exports),
                  );
                  return (
                    <div
                      key={entry.week}
                      className="flex min-w-8 flex-1 flex-col items-center gap-1"
                      title={`${entry.week}: ${entry.exports}`}
                    >
                      <div
                        className="w-full rounded-t bg-jade-500"
                        style={{
                          height: `${Math.max(4, (entry.exports / peak) * 80)}px`,
                        }}
                      />
                      <span className="text-[0.6rem] whitespace-nowrap text-mist-500">
                        {entry.week.split("-")[1]}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : null}
            <p className="mt-2 text-xs text-mist-500">
              Dawah creators typically publish 3–5 short videos a week.
            </p>
          </Card>

          <Card className="mt-4">
            <SectionTitle>Batches &amp; brand kits</SectionTitle>
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <Detail label="Batches started" value={insights.batchesStarted} />
              <Detail
                label="Batches finished"
                value={insights.batchesCompleted}
              />
              <Detail
                label="Items failed"
                value={insights.batchItemsFailed}
              />
              <Detail label="Kits created" value={insights.kitsCreated} />
            </dl>
          </Card>
        </>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={reload}>
          Refresh
        </Button>
        {confirmClear ? (
          <>
            <Button
              variant="danger"
              onClick={async () => {
                await clearEvents();
                setConfirmClear(false);
                reload();
              }}
            >
              Yes, delete history
            </Button>
            <Button variant="ghost" onClick={() => setConfirmClear(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmClear(true)}>
            Clear history
          </Button>
        )}
        <Link
          href="/studio"
          className="ml-auto text-sm text-mist-400 underline underline-offset-4 hover:text-mist-100"
        >
          Back to the Studio
        </Link>
      </div>
    </div>
  );
}

function surahNameFor(ref: string): string {
  const surah = SURAHS[Number(ref.split(":")[0]) - 1];
  return surah?.englishName ?? "";
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="surface rounded-xl2 p-4">
      <p className="font-display text-2xl text-mist-100">{value}</p>
      <p className="mt-0.5 text-xs text-mist-500">{label}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-[0.68rem] tracking-[0.14em] text-mist-500 uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 text-mist-100">{value}</dd>
    </div>
  );
}
