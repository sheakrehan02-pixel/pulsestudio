"use client";

interface PhotoBackdropProps {
  src: string;
  alt?: string;
  dim?: number;
}

export default function PhotoBackdrop({ src, alt = "", dim = 0.42 }: PhotoBackdropProps) {
  const paper = Math.min(0.88, 0.58 + dim * 0.35);
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden={!alt}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className="photo-wash absolute inset-0 h-full w-full object-cover"
      />
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, rgba(243, 230, 200, ${paper}) 0%, rgba(226, 204, 164, ${Math.min(0.92, paper + 0.06)}) 100%)`,
        }}
      />
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage: 'url("/textures/parchment.jpg")',
          backgroundSize: "380px 380px",
          mixBlendMode: "multiply",
        }}
      />
    </div>
  );
}
