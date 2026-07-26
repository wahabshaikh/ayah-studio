"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useOnline } from "@/lib/hooks";

const NAV = [
  { href: "/studio", label: "Studio" },
  { href: "/batch", label: "Batch" },
  { href: "/kits", label: "Brand kits" },
  { href: "/insights", label: "Insights" },
  { href: "/help", label: "Help" },
];

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const online = useOnline();
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") {
      return;
    }
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              setUpdateReady(true);
            }
          });
        });
      })
      .catch(() => {
        // Offline support is an enhancement; failure must not block the editor.
      });
  }, []);

  const isLanding = pathname === "/";

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-jade-500 focus:px-4 focus:py-2 focus:text-ink-950"
      >
        Skip to content
      </a>

      {!online ? (
        <div
          role="status"
          className="sticky top-0 z-40 bg-warn-500/15 px-4 py-2 text-center text-xs text-warn-500"
        >
          You&rsquo;re offline — changes are saved locally and will sync when
          you&rsquo;re back online.
        </div>
      ) : null}

      {updateReady ? (
        <div className="sticky top-0 z-40 flex items-center justify-center gap-3 bg-jade-500/15 px-4 py-2 text-xs text-jade-300">
          A new version is ready.
          <button
            onClick={() => window.location.reload()}
            className="rounded-full bg-jade-500 px-3 py-1 font-semibold text-ink-950"
          >
            Reload
          </button>
        </div>
      ) : null}

      {!isLanding ? (
        <header className="sticky top-0 z-30 border-b border-jade-500/10 bg-ink-950/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <Logo />
              <span className="font-display text-base tracking-wide">
                Ayah Studio
              </span>
            </Link>
            <nav aria-label="Main" className="ml-auto">
              <ul className="scroll-hide flex items-center gap-1 overflow-x-auto">
                {NAV.map((item) => {
                  const active = pathname.startsWith(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`inline-flex h-9 items-center rounded-lg px-3 text-sm whitespace-nowrap transition-colors ${
                          active
                            ? "bg-jade-500/15 text-jade-300"
                            : "text-mist-400 hover:bg-ink-850 hover:text-mist-100"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </header>
      ) : null}

      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}

export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role="img"
      aria-label="Ayah Studio"
      fill="none"
    >
      <rect width="32" height="32" rx="9" fill="#0f2a22" />
      <path
        d="M16 5.5l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-2.9-5.4 2.9 1.2-6-4.5-4.2 6.1-.8L16 5.5z"
        stroke="#d4af37"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="3" stroke="#2fbf8f" strokeWidth="1.3" />
    </svg>
  );
}
