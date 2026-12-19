import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";

const PHOTO_CREDITS = [
  {
    title: "Portrait of Wolfgang Amadeus Mozart",
    detail: "Barbara Krafft, 1819. Public-domain painting, photographed reproduction via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Wolfgang-amadeus-mozart_1.jpg",
  },
  {
    title: "Mozart at the piano, unfinished",
    detail: "Joseph Lange, 1782–83. Public domain, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Mozart-Lange.jpg",
  },
  {
    title: "Eine kleine Nachtmusik autograph",
    detail: "Wolfgang Amadeus Mozart manuscript. Public domain, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Mozart_-_Eine_kleine_Nachtmusik_K.525_autograph.png",
  },
  {
    title: "Kurhaus Wiesbaden stage with grand piano",
    detail: "Photograph by Gerda Arendt. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:RFM,_Kurhaus_Wiesbaden,_stage_with_grand_piano_for_Sokolov_recital.jpg",
  },
  {
    title: "Piano keys",
    detail: "Photograph by Maciej Korsan / StockSnap. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Keys-piano-sh.jpg",
  },
  {
    title: "Close-up piano keyboard",
    detail: "Photographs by Raysonho. CC0, via Wikimedia Commons. Used for the paper-cut keys and keyboard pictures.",
    href: "https://commons.wikimedia.org/wiki/File:PianoKeyboard3.jpg",
  },
  {
    title: "Piano keys, close study",
    detail: "Photograph by Žiga. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Klavir.jpg",
  },
  {
    title: "Hands, score, and keyboard",
    detail: "Photograph by Louis Smith / divine_media. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Playing_the_piano_with_a_score_(Unsplash).jpg",
  },
  {
    title: "Pianist hands in black and white",
    detail: "Photograph by Guang Yang. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Pianist_hands_in_black_and_white_(Unsplash).jpg",
  },
  {
    title: "Cristofori grand piano, 1720",
    detail: "Metropolitan Museum of Art. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Grand_Piano_MET_DP300941.jpg",
  },
  {
    title: "Maelzel metronome, c. 1821",
    detail: "Metropolitan Museum of Art. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Metronome_MET_215848.jpg",
  },
  {
    title: "Side (snare) drum",
    detail: "Metropolitan Museum of Art. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Side_(Snare)_Drum_MET_DP58.82.jpg",
  },
  {
    title: "Tielke violin, c. 1685",
    detail: "Metropolitan Museum of Art. CC0, via Wikimedia Commons.",
    href: "https://commons.wikimedia.org/wiki/File:Violin_MET_255844.jpg",
  },
];

const SOUND_CREDITS = [
  {
    title: "Steinway B piano, mf, C2–C6",
    detail: "University of Iowa Musical Instrument Samples. Recorded by Lawrence Fritts. The studio states the samples may be downloaded and used without restriction. Converted from AIFF to mono MP3 and faded for the browser.",
    href: "https://theremin.music.uiowa.edu/MISpiano.html",
  },
  {
    title: "Woodblock and clave",
    detail: "University of Iowa MIS hand percussion, mf. Same unrestricted-use statement. Converted to MP3.",
    href: "https://theremin.music.uiowa.edu/MIShandpercussion.html",
  },
  {
    title: "Iowa hi-hat",
    detail: "University of Iowa MIS cymbals, hi-hat normal mf. Converted to MP3.",
    href: "https://theremin.music.uiowa.edu/MIScymbals.html",
  },
  {
    title: "Bass drum, snare, closed hi-hat",
    detail: "Wikimedia Commons drum-kit recordings: Bass drum.ogg, Snare drum unmuffled.ogg, Hi hat closed.ogg. Converted to MP3 and trimmed.",
    href: "https://commons.wikimedia.org/wiki/Category:Sounds_of_drum-kit_instruments",
  },
  {
    title: "Violin, flute, and marimba",
    detail: "University of Iowa MIS. Violin arco, flute with vibrato, and marimba yarn mallets. Converted to MP3 and split into single notes.",
    href: "https://theremin.music.uiowa.edu/mis.html",
  },
];

export default function CreditsPage() {
  return (
    <div className="parchment-page min-h-screen px-5 pb-28 pt-10">
      <div className="mx-auto max-w-3xl">
        <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: "var(--brass)" }}>
          Sources
        </p>
        <h1 className="sheet-title mt-2 font-display text-5xl">Credits</h1>
        <p className="mt-4 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          This prototype uses other people’s photographs, a Mozart manuscript, museum object photos, and recorded instruments.
          Nothing here is an AI-generated stand-in for those sources. Files were resized, converted, or trimmed for the web.
        </p>

        <h2 className="mt-10 font-display text-3xl">Photographs and manuscript</h2>
        <ul className="mt-4 space-y-4">
          {PHOTO_CREDITS.map((item) => (
            <li key={item.title} className="border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
              <a href={item.href} className="font-medium underline-offset-2 hover:underline" style={{ color: "var(--paper)" }}>
                {item.title}
              </a>
              <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>{item.detail}</p>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 font-display text-3xl">Recorded sound</h2>
        <ul className="mt-4 space-y-4">
          {SOUND_CREDITS.map((item) => (
            <li key={item.title} className="border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
              <a href={item.href} className="font-medium underline-offset-2 hover:underline" style={{ color: "var(--paper)" }}>
                {item.title}
              </a>
              <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>{item.detail}</p>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 font-display text-3xl">Textures</h2>
        <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Membeth, medieval parchment surface. CC0, via{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Pergament.1.jpg" className="underline underline-offset-2">
            Wikimedia Commons
          </a>
          . Dan-yell, blank staff paper, public domain. Manjil Aryal, beige masking tape, CC0, via the{" "}
          <a href="https://wordpress.org/photos/photo/38768c59e6/" className="underline underline-offset-2">
            WordPress Photo Directory
          </a>
          .
        </p>

        <p className="mt-10 text-sm">
          <Link href="/" className="underline underline-offset-4" style={{ color: "var(--brass)" }}>
            Back to the practice room
          </Link>
        </p>
      </div>
      <SiteFooter compact />
    </div>
  );
}
