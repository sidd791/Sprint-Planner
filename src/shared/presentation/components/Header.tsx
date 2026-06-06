"use client";

import React from "react";
import { useTheme } from "@/app/providers";
import { Sun, Moon, Zap } from "lucide-react";

export function Header() {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-50 w-full glass-panel border-b border-border/40 py-4 px-6 md:px-12 flex justify-between items-center transition-colors duration-200">
      <div className="flex items-center gap-3">
        <div className="bg-primary p-2 rounded-xl flex items-center justify-center text-primary-foreground shadow-md shadow-primary/20">
          <Zap className="h-5 w-5 fill-current" />
        </div>
        <div className="flex items-baseline">
          <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            WealthAI
          </span>
          <span className="font-semibold text-xs text-muted-foreground ml-1.5 uppercase tracking-wider hidden sm:inline-block">
            Sprint Planner
          </span>
        </div>
      </div>
      <button
        onClick={toggleTheme}
        className="p-2.5 rounded-xl border border-border/40 bg-card hover:bg-secondary text-foreground transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/40"
        aria-label="Toggle theme"
      >
        {theme === "light" ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
      </button>
    </header>
  );
}
