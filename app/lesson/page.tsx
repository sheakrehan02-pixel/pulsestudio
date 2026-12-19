"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LessonRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/labs/rhythm");
  }, [router]);
  return (
    <div className="flex min-h-screen items-center justify-center" style={{ color: "var(--text-muted)" }}>
      Opening Rhythm Lab…
    </div>
  );
}
