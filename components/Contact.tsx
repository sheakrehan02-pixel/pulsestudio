import { ISSUES_URL, SUPPORT_EMAIL } from "@/lib/brand";

export default function Contact() {
  return (
    <p>
      {SUPPORT_EMAIL ? (
        <>Write to <a className="underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</>
      ) : (
        <>Post on the <a className="underline underline-offset-4" href={ISSUES_URL}>project&rsquo;s GitHub page</a>. Posts there are public, so leave out anything personal.</>
      )}
    </p>
  );
}
