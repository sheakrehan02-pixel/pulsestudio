"use client";

import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

export default function SiteFooter({ compact = false }: { compact?: boolean }) {
  return (
    <footer
      className={`relative z-10 px-5 ${compact ? "pb-24 pt-6" : "py-10"}`}
      style={{ color: "var(--text-muted)" }}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-2 text-xs leading-relaxed sm:flex-row sm:items-end sm:justify-between">
        <p>
          Photographs, manuscript, parchment, and instrument samples are credited on the{" "}
          <Link href="/credits" className="underline underline-offset-2" style={{ color: "var(--ink)" }}>
            credits page
          </Link>
          . Piano samples: University of Iowa Steinway B, recorded by Lawrence Fritts.
        </p>
        <p className="shrink-0">{APP_NAME}, a paper practice book</p>
      </div>
    </footer>
  );
}
