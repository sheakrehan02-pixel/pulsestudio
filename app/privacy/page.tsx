import type { Metadata } from "next";
import Contact from "@/components/Contact";
import SiteFooter from "@/components/SiteFooter";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Privacy, ${APP_NAME}` };

export default function PrivacyPage() {
  return (
    <main className="parchment-page">
      <article className="mx-auto max-w-2xl space-y-5 px-5 pb-8 pt-12 text-base leading-relaxed">
        <h1 className="sheet-title font-display text-5xl">Privacy</h1>
        <p>Last changed December 26, 2026.</p>
        <p className="font-display text-2xl leading-snug">{APP_NAME} doesn&rsquo;t collect anything about you.</p>
        <p>
          There are no accounts, ads, trackers or analytics. The app never asks for your name, your location or your
          microphone.
        </p>
        <h2 className="pt-3 font-display text-3xl">What stays on your device</h2>
        <p>
          Your scores, streak, practice time and settings are saved on your own phone or in your own browser so the app
          can pick up where you left off. They aren&rsquo;t sent to us or to anyone else.
        </p>
        <p>
          To erase them, open Stats, scroll to Settings and choose &ldquo;Erase my progress.&rdquo; Deleting the app also
          removes them. If you back up your phone, your backup may include them.
        </p>
        <h2 className="pt-3 font-display text-3xl">Reminders</h2>
        <p>
          The iPhone app can remind you to practise once a day. It&rsquo;s off until you turn it on. The reminder is set on
          your phone and doesn&rsquo;t go through a server.
        </p>
        <h2 className="pt-3 font-display text-3xl">The website</h2>
        <p>
          The web version is hosted by Vercel, which handles your internet address to deliver the pages, as every web
          host does. The iPhone app carries everything inside it and works with no connection.
        </p>
        <h2 className="pt-3 font-display text-3xl">Children</h2>
        <p>Because nothing is collected from anyone, nothing is collected from children.</p>
        <h2 className="pt-3 font-display text-3xl">Questions</h2>
        <Contact />
      </article>
      <SiteFooter compact />
    </main>
  );
}
