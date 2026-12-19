"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PianoRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/labs/pitch");
  }, [router]);
  return (
    <div className="flex min-h-screen items-center justify-center" style={{ color: "var(--text-muted)" }}>
      Opening Pitch Lab…
    </div>
  );
}
