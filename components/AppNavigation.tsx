"use client";

import { usePathname, useRouter } from "next/navigation";
import { playClickSound, stopAllAudio } from "@/lib/audio";

export default function AppNavigation() {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { path: "/studio", label: "Studio" },
    { path: "/labs", label: "Labs" },
    { path: "/labs/creativity", label: "Create" },
    { path: "/progress", label: "Stats" },
    { path: "/credits", label: "Credits" },
  ];

  const handleNavigation = (path: string) => {
    if (pathname !== path) {
      stopAllAudio();
      void playClickSound();
      router.push(path);
    }
  };

  if (pathname === "/") {
    return null;
  }

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 safe-area-inset-bottom"
      style={{
        background: "rgba(232, 210, 168, 0.94)",
        borderTop: "1px solid rgba(110, 74, 36, 0.28)",
      }}
    >
      <div className="flex h-16 items-center justify-around px-2">
        {navItems.map((item) => {
          const isActive =
            pathname === item.path ||
            (item.path === "/labs" && pathname.startsWith("/labs/") && pathname !== "/labs/creativity");
          return (
            <button
              key={item.path}
              onClick={() => handleNavigation(item.path)}
              className="relative flex h-full flex-1 flex-col items-center justify-center text-[11px] uppercase tracking-[0.16em]"
              style={{ color: isActive ? "var(--ink)" : "var(--text-muted)" }}
            >
              {item.label}
              {isActive && (
                <span className="absolute bottom-2 h-px w-8" style={{ background: "var(--brass)" }} />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
