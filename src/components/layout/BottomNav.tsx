"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const primaryItems = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/tasks", label: "Tasks", icon: "✅" },
  { href: "/habits", label: "Habits", icon: "🔥" },
  { href: "/focus", label: "Focus", icon: "🎯" },
];

const moreItems = [
  { href: "/budget", label: "Budget", icon: "💰" },
  { href: "/goals", label: "Goals", icon: "🏆" },
  { href: "/routines", label: "Routines", icon: "📋" },
  { href: "/reflect", label: "Reflect", icon: "📝" },
  { href: "/dopamine", label: "Dopamine", icon: "🧠" },
];

export function BottomNav() {
  const pathname = usePathname();
  const [showMore, setShowMore] = useState(false);
  const isMoreActive = moreItems.some((item) => pathname === item.href);

  return (
    <>
      {/* Overlay */}
      {showMore && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setShowMore(false)}
        />
      )}

      {/* More menu slide-up */}
      <div
        className={`fixed bottom-14 left-0 right-0 z-50 md:hidden transition-transform duration-200 ${
          showMore ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-2 mb-1 rounded-xl border border-border bg-card p-3 shadow-lg">
          <div className="grid grid-cols-3 gap-2">
            {moreItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setShowMore(false)}
                  className={`flex flex-col items-center gap-1 rounded-lg px-2 py-3 text-xs transition-colors ${
                    isActive
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent/50"
                  }`}
                >
                  <span className="text-2xl">{item.icon}</span>
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom nav bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card md:hidden">
        <div className="flex items-center justify-around">
          {primaryItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs transition-colors ${
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setShowMore(!showMore)}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs transition-colors ${
              isMoreActive || showMore
                ? "text-foreground"
                : "text-muted-foreground"
            }`}
          >
            <span className="text-xl">☰</span>
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
