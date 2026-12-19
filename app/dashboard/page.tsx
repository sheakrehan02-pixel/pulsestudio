"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DashboardRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/progress");
  }, [router]);
  return (
    <div className="flex min-h-screen items-center justify-center" style={{ color: "var(--text-muted)" }}>
      Opening stats…
    </div>
  );
}
