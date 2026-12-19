"use client";

interface PhotoBackdropProps {
  src: string;
  alt?: string;
  dim?: number;
}

export default function PhotoBackdrop({ src, alt = "", dim = 0.62 }: PhotoBackdropProps) {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden={!alt}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ filter: "saturate(0.86) contrast(1.05)" }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, rgba(18,12,9,${dim * 0.72}) 0%, rgba(18,12,9,${dim}) 55%, rgba(18,12,9,${Math.min(0.92, dim + 0.18)}) 100%)`,
        }}
      />
      <div className="paper-grain absolute inset-0 opacity-[0.18]" />
    </div>
  );
}
