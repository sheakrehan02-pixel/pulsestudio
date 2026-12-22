"use client";

const CRUMBS = [
  { src: "/textures/crumbs/crumb-1.png", top: "8%", left: "4%", rotate: -18, width: 42 },
  { src: "/textures/crumbs/crumb-2.png", top: "18%", left: "92%", rotate: 22, width: 36 },
  { src: "/textures/crumbs/crumb-3.png", top: "46%", left: "2%", rotate: 12, width: 48 },
  { src: "/textures/crumbs/crumb-4.png", top: "62%", left: "94%", rotate: -28, width: 40 },
  { src: "/textures/crumbs/crumb-5.png", top: "78%", left: "7%", rotate: 8, width: 34 },
  { src: "/textures/crumbs/crumb-6.png", top: "86%", left: "88%", rotate: -14, width: 46 },
  { src: "/textures/crumbs/crumb-7.png", top: "33%", left: "96%", rotate: 30, width: 28 },
  { src: "/textures/crumbs/crumb-8.png", top: "71%", left: "48%", rotate: -6, width: 30 },
];

// Wide screens only. On a phone there is no margin, so the scraps covered text and buttons.
export default function PaperCrumbs() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[5] hidden overflow-hidden xl:block" aria-hidden>
      {CRUMBS.map((crumb) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={crumb.src}
          src={crumb.src}
          alt=""
          className="absolute opacity-80"
          style={{
            top: crumb.top,
            left: crumb.left,
            width: crumb.width,
            transform: `rotate(${crumb.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}
