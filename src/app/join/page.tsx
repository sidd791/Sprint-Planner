"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/shared/presentation/components/Header";
import { ArrowRight, User } from "lucide-react";

function JoinForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [displayName, setDisplayName] = useState("");
  const [roomCode, setRoomCode] = useState("");

  useEffect(() => {
    const code = searchParams.get("code");
    if (code) {
      setRoomCode(code.toUpperCase());
    }
  }, [searchParams]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || roomCode.trim().length !== 6) return;

    // Route directly to planning room passing name as param
    router.push(`/room/${roomCode.toUpperCase()}?name=${encodeURIComponent(displayName)}`);
  };

  return (
    <div className="glass-panel w-full max-w-md rounded-3xl p-8 border border-border/40 shadow-glass-card">
      <div className="text-center mb-8">
        <div className="bg-primary/10 p-3 rounded-2xl w-fit mx-auto text-primary mb-4">
          <User className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">Join Planning Poker</h1>
        <p className="text-muted text-sm mt-2">
          Set your developer handle to join the sprint estimation panel.
        </p>
      </div>

      <form onSubmit={handleJoin} className="space-y-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-muted">
              6-Digit Room Code
            </label>
            <input
              type="text"
              placeholder="e.g. ABCD12"
              maxLength={6}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 rounded-xl border border-border bg-card/50 text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-sm tracking-wider uppercase font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-muted">
              Your Display Name
            </label>
            <input
              type="text"
              placeholder="e.g. Sarah Connor"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-border bg-card/50 text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-sm font-medium"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-primary hover:bg-primary/95 text-white py-3.5 px-4 rounded-xl font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all flex items-center justify-center gap-2 group text-sm"
        >
          <span>Enter Room</span>
          <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </form>
    </div>
  );
}

export default function JoinRoomPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground relative">
      <div className="absolute top-0 left-1/3 w-80 h-80 bg-primary/10 rounded-full blur-[100px] pointer-events-none" />

      <Header />

      <main className="flex-1 flex items-center justify-center p-6 relative z-10">
        <Suspense
          fallback={
            <div className="glass-panel w-full max-w-md rounded-3xl p-8 border border-border/40 shadow-glass-card text-center text-muted">
              Loading settings...
            </div>
          }
        >
          <JoinForm />
        </Suspense>
      </main>
    </div>
  );
}
