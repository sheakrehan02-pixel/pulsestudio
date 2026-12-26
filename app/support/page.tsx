import type { Metadata } from "next";
import Contact from "@/components/Contact";
import SiteFooter from "@/components/SiteFooter";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Help, ${APP_NAME}` };

const ANSWERS = [
  ["I can't hear anything", "Turn the volume up while a sound is playing, and check that headphones aren't connected in another room. In a web browser, an iPhone's silent switch also mutes the sound."],
  ["My taps are marked late, but I'm on the beat", "Bluetooth headphones play sound a moment after the phone sends it. Use the phone's speaker or wired headphones for the rhythm rooms."],
  ["My streak went back to zero", "A streak needs one finished lab each day, by your phone's calendar. Missing a day starts it again."],
  ["Can I move my progress to a new phone?", "There's no account, so it doesn't sync. An iPhone backup restored to the new phone may bring it along."],
  ["How do I start over?", "Open Stats, scroll to Settings and choose “Erase my progress.”"],
];

export default function SupportPage() {
  return (
    <main className="parchment-page">
      <article className="mx-auto max-w-2xl space-y-5 px-5 pb-8 pt-12 text-base leading-relaxed">
        <h1 className="sheet-title font-display text-5xl">Help</h1>
        {ANSWERS.map(([q, a]) => (
          <section key={q}>
            <h2 className="pt-3 font-display text-2xl">{q}</h2>
            <p className="mt-1">{a}</p>
          </section>
        ))}
        <h2 className="pt-3 font-display text-3xl">Something else</h2>
        <Contact />
      </article>
      <SiteFooter compact />
    </main>
  );
}
