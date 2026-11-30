"use client";

import { useState } from "react";
import { Compass, Home } from "lucide-react";
import { DiscoverExperience } from "@/components/DiscoverExperience";

type MainTab = "home" | "discover";

export function AppShell() {
  const [activeTab, setActiveTab] = useState<MainTab>("discover");

  return (
    <div className="h-dvh flex flex-col bg-white text-[#111111] overflow-hidden">
      {/* Top Brand Header matching coy. */}
      <header className="shrink-0 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-13 w-full max-w-[560px] items-center px-5 pt-1">
          <span className="text-[30px] font-extrabold tracking-tight leading-none text-[#111111] select-none">
            coy<span className="text-[#FF3B7F]">.</span>
          </span>
        </div>
      </header>

      {/* Centered app column matching Coy width */}
      <main className="flex-1 min-h-0 flex flex-col w-full mx-auto max-w-[560px] px-5 pb-[68px] overflow-y-auto">
        {activeTab === "home" ? (
          <section
            aria-label="Home"
            data-testid="home-blank-view"
            className="min-h-[65vh]"
          />
        ) : (
          <DiscoverExperience />
        )}
      </main>

      {/* Full-width bottom navigation bar matching Coy screenshot */}
      <nav
        aria-label="Main navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t-2 border-[#111111] bg-white"
      >
        <div className="mx-auto grid max-w-[560px] grid-cols-2 h-[66px]">
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            aria-current={activeTab === "home" ? "page" : undefined}
            className="flex flex-col items-center justify-center gap-1 cursor-pointer group"
          >
            <span
              className={`flex h-9 w-16 items-center justify-center rounded-full transition ${
                activeTab === "home"
                  ? "bg-[#FF3B7F] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                  : "text-zinc-500 group-hover:text-[#111111]"
              }`}
            >
              <Home className="h-5 w-5 stroke-[2.2]" />
            </span>
            <span
              className={`text-xs leading-none ${
                activeTab === "home"
                  ? "font-bold text-[#111111]"
                  : "font-medium text-zinc-500"
              }`}
            >
              Home
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("discover")}
            aria-current={activeTab === "discover" ? "page" : undefined}
            className="flex flex-col items-center justify-center gap-1 cursor-pointer group"
          >
            <span
              className={`flex h-9 w-16 items-center justify-center rounded-full transition ${
                activeTab === "discover"
                  ? "bg-[#FF3B7F] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                  : "text-zinc-500 group-hover:text-[#111111]"
              }`}
            >
              <Compass className="h-5 w-5 stroke-[2.2]" />
            </span>
            <span
              className={`text-xs leading-none ${
                activeTab === "discover"
                  ? "font-bold text-[#111111]"
                  : "font-medium text-zinc-500"
              }`}
            >
              Discover
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
