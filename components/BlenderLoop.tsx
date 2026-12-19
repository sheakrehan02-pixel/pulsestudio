"use client";

interface BlenderLoopProps {
  src: string;
  poster: string;
  label: string;
  className?: string;
}

export default function BlenderLoop({ src, poster, label, className = "" }: BlenderLoopProps) {
  return (
    <figure className={`overflow-hidden ${className}`}>
      <video
        className="h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        poster={poster}
        aria-label={label}
      >
        <source src={src} type="video/mp4" />
      </video>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}
