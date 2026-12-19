"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CreativityRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/labs/creativity");
  }, [router]);
  return (
    <div className="flex min-h-screen items-center justify-center" style={{ color: "var(--text-muted)" }}>
      Opening Creativity Sandbox…
    </div>
  );
}
