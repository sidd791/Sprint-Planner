"use client";

import React, { useState } from "react";
import { Header } from "@/shared/presentation/components/Header";
import { Plus, Users, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LandingPage() {
  const router = useRouter();
  const [roomTitle, setRoomTitle] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomTitle.trim()) return;

    try {
      setLoading(true);
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: roomTitle.trim() }),
      });

      if (!res.ok) {
        throw new Error("Failed to create room");
      }

      const room = await res.json();
      router.push(`/room/${room.roomCode}`);
    } catch (err) {
      console.error("❌ Error creating room:", err);
      alert("Failed to create planning room. Please check connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomCode.trim().length !== 6) return;
    router.push(`/room/${roomCode.toUpperCase().trim()}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground overflow-x-hidden relative">
      {/* Background gradients */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-[120px] pointer-events-none" />

      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-12 py-16 flex flex-col items-center justify-center relative z-10">
        {/* Hero Header */}
        <div className="text-center max-w-3xl mb-16 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-semibold uppercase tracking-wider mb-2">
            <span>✨ Realtime Planning Poker</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-tight">
            WealthAI{" "}
            <span className="bg-gradient-to-r from-primary via-indigo-500 to-accent bg-clip-text text-transparent">
              Sprint Planner
            </span>
          </h1>
          <p className="text-lg md:text-xl text-muted font-normal max-w-2xl mx-auto">
            Fast, collaborative sprint estimation for modern engineering teams. Cast votes, reveal
            cards, and align story points in real-time.
          </p>
        </div>

        {/* Action Forms */}
        <div className="grid md:grid-cols-2 gap-8 w-full max-w-4xl">
          {/* Card 1: Create Room */}
          <div className="glass-panel rounded-3xl p-8 border border-border/40 shadow-glass-card hover:shadow-glass-card-hover transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="bg-primary/10 p-3 rounded-2xl w-fit text-primary mb-6">
                <Plus className="h-6 w-6" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Create a Planning Room</h2>
              <p className="text-muted text-sm mb-6">
                Initialize a secure session and invite your engineers to start voting instantly.
              </p>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-muted">
                  Room Name / Sprint Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sprint 24 Planning"
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-card/50 text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-sm"
                  required
                  disabled={loading}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary/95 text-white py-3.5 px-4 rounded-xl font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all flex items-center justify-center gap-2 group text-sm"
                disabled={loading}
              >
                <span>{loading ? "Creating..." : "Create Room"}</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          </div>

          {/* Card 2: Join Room */}
          <div className="glass-panel rounded-3xl p-8 border border-border/40 shadow-glass-card hover:shadow-glass-card-hover transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="bg-accent/10 p-3 rounded-2xl w-fit text-accent mb-6">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Join Existing Room</h2>
              <p className="text-muted text-sm mb-6">
                Enter a 6-character room code shared by your Scrum Master to join the active
                session.
              </p>
            </div>

            <form onSubmit={handleJoinRoom} className="space-y-4">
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
              <button
                type="submit"
                className="w-full bg-secondary hover:bg-secondary/80 text-foreground py-3.5 px-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 text-sm border border-border/40"
              >
                <span>Join Room</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="mt-24 grid grid-cols-2 md:grid-cols-4 gap-6 w-full max-w-4xl text-center">
          <div className="p-4 rounded-2xl bg-card border border-border/40">
            <h4 className="text-2xl font-bold text-primary">Real-time</h4>
            <p className="text-xs text-muted-foreground mt-1">Websocket connection</p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border/40">
            <h4 className="text-2xl font-bold text-primary">No Login</h4>
            <p className="text-xs text-muted-foreground mt-1">Instant developer access</p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border/40">
            <h4 className="text-2xl font-bold text-primary">Secured</h4>
            <p className="text-xs text-muted-foreground mt-1">Self-destructing rooms</p>
          </div>
          <div className="p-4 rounded-2xl bg-card border border-border/40">
            <h4 className="text-2xl font-bold text-primary">Aesthetic</h4>
            <p className="text-xs text-muted-foreground mt-1">Premium dark & light UX</p>
          </div>
        </div>
      </main>

      <footer className="py-8 text-center text-xs text-muted border-t border-border/20">
        © {new Date().getFullYear()} WealthAI. All rights reserved.
      </footer>
    </div>
  );
}
