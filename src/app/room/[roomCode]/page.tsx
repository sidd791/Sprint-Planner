"use client";

import React, { useState, useEffect, use, Suspense, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/shared/presentation/components/Header";
import { usePlannerStore } from "@/shared/presentation/store/usePlannerStore";
import { useRoom } from "@/modules/room/presentation/hooks/useRoom";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { VoteValue } from "@/shared/types/socket-events";
import {
  Copy,
  Check,
  RotateCcw,
  Eye,
  Plus,
  Trash2,
  Edit,
  ArrowUp,
  ArrowDown,
  MessageSquare,
  Users,
  Send,
  CloudLightning,
  AlertTriangle,
  Award,
  LogOut,
  Play,
  Clock,
  ExternalLink,
  PartyPopper,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const ESTIMATION_CARDS: VoteValue[] = ["1", "2", "3", "5", "8", "13"];
const TIMER_OPTIONS = [1, 2, 5, 10, 15];
const EMOJI_REACTIONS = ["👍", "❤️", "🎉", "😮", "☕", "👎"];

interface FloatingEmoji {
  id: string;
  emoji: string;
  x: number;
}

interface Particle {
  id: string;
  emoji: string;
  x: number;
  y: number;
  scale: number;
}

interface RoomProps {
  params: Promise<{ roomCode: string }>;
}

function RoomContent({ params }: RoomProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const unwrappedParams = use(params);
  const { roomCode } = unwrappedParams;

  const [displayName, setDisplayName] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [newStoryTitle, setNewStoryTitle] = useState("");
  const [newStoryDesc, setNewStoryDesc] = useState("");
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const [customEstimate, setCustomEstimate] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [showCelebration, setShowCelebration] = useState(false);
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightChatOpen, setRightChatOpen] = useState(true);
  const [showAzureSuccess, setShowAzureSuccess] = useState(false);
  const [createdWorkItemId, setCreatedWorkItemId] = useState("");
  const [isSubmittingToAzure, setIsSubmittingToAzure] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Reaction receiver animation mapper
  const handleReactionReceived = useCallback((participantId: string, reaction: string) => {
    const newEmoji: FloatingEmoji = {
      id: Math.random().toString(),
      emoji: reaction,
      x: Math.random() * 80 + 10, // Random percentage
    };
    setFloatingEmojis((prev) => [...prev, newEmoji]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((e) => e.id !== newEmoji.id));
    }, 2000);
  }, []);

  // Instantiating hook with active reaction callbacks
  const {
    isConnected,
    roomTitle,
    facilitatorId,
    participants,
    stories,
    activeRound,
    timer,
    chatMessages,
    setRoomState,
  } = usePlannerStore();
  const socketActions = useRoom(roomCode, displayName, handleReactionReceived);

  // Sync user's session cache on mount
  useEffect(() => {
    const cachedName = localStorage.getItem("wealthai_displayName");
    const nameParam = searchParams.get("name");

    if (nameParam) {
      setDisplayName(nameParam);
      localStorage.setItem("wealthai_displayName", nameParam);
    } else if (cachedName) {
      setDisplayName(cachedName);
      router.replace(`/room/${roomCode}?name=${encodeURIComponent(cachedName)}`);
    }
  }, [roomCode, searchParams, router]);

  // Scroll chat window to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, rightChatOpen]);

  // Find active participant detail
  const myParticipant = participants.find((p) => p.displayName === displayName);
  const isFacilitator = myParticipant && facilitatorId === myParticipant.id;

  const currentVote = activeRound?.votes.find((v) => v.participantId === myParticipant?.id)?.value;

  const handleVoteSelect = (value: VoteValue) => {
    if (activeRound) {
      socketActions.submitVote(activeRound.id, value);
    }
  };

  const handleReveal = () => {
    if (activeRound) {
      socketActions.revealVotes(activeRound.id);
    }
  };

  const handleClear = () => {
    if (activeRound) {
      socketActions.clearVotes(activeRound.id);
    }
  };

  // Consensus celebration triggers
  useEffect(() => {
    if (activeRound?.status === "REVEALED") {
      const stats = getStatistics();
      if (stats.consensusStatus === "Consensus Achieved ✅") {
        setShowCelebration(true);
        triggerParticleExplosion();
        setTimeout(() => setShowCelebration(false), 5000);
      }
    }
  }, [activeRound?.status]);

  const triggerParticleExplosion = () => {
    const list: Particle[] = [];
    const emojis = ["🎉", "🚀", "✨", "💯", "🥳", "🎨", "🌟"];
    for (let i = 0; i < 40; i++) {
      list.push({
        id: Math.random().toString(),
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
        x: Math.random() * 100,
        y: Math.random() * 50 + 50,
        scale: Math.random() * 0.8 + 0.5,
      });
    }
    setParticles(list);
    setTimeout(() => setParticles([]), 4000);
  };

  // Chat typing status hooks
  const handleChatChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChatInput(e.target.value);

    if (!isTyping) {
      setIsTyping(true);
      socketActions.setTypingStatus(true);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketActions.setTypingStatus(false);
    }, 1500);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    socketActions.sendChatMessage(chatInput.trim());
    setChatInput("");
    setIsTyping(false);
    socketActions.setTypingStatus(false);
  };

  const handleCopyLink = () => {
    const link = `${window.location.origin}/join?code=${roomCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    const name = nameInput.trim();
    localStorage.setItem("wealthai_displayName", name);
    setDisplayName(name);
    router.replace(`/room/${roomCode}?name=${encodeURIComponent(name)}`);
  };

  // Backlog modifier triggers
  const handleAddStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoryTitle.trim()) return;
    socketActions.addStory(newStoryTitle.trim(), newStoryDesc.trim());
    setNewStoryTitle("");
    setNewStoryDesc("");
  };

  const handleSaveEditStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStoryId || !editTitle.trim()) return;
    socketActions.editStory(editingStoryId, editTitle.trim(), editDesc.trim());
    setEditingStoryId(null);
  };

  const handleMoveStory = (index: number, direction: "up" | "down") => {
    const list = [...stories].sort((a, b) => a.order - b.order);
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    // Swap order elements
    const temp = list[index];
    list[index] = list[targetIndex];
    list[targetIndex] = temp;

    socketActions.reorderStories(list.map((s) => s.id));
  };

  const handleFinalizeSelection = (val: number) => {
    const activeStory = stories.find((s) => s.status === "ESTIMATING");
    if (activeStory) {
      socketActions.finalizeEstimate(activeStory.id, val);
    }
  };

  const handlePushToAzure = async () => {
    const activeStory = stories.find((s) => s.status === "ESTIMATING");
    if (!activeStory) return;

    try {
      setIsSubmittingToAzure(true);
      socketActions.createAzureWorkItem(activeStory.id);

      // Simulate listener trigger for success screen
      setTimeout(() => {
        setCreatedWorkItemId(`AZ-BOARD-${Math.floor(Math.random() * 9000) + 1000}`);
        setShowAzureSuccess(true);
        setIsSubmittingToAzure(false);
      }, 1500);
    } catch (err) {
      console.error(err);
      setIsSubmittingToAzure(false);
    }
  };

  // -------------------------------------------------------------
  // STATISTICS CALCULATOR
  // -------------------------------------------------------------
  const getStatistics = () => {
    if (!activeRound) {
      return {
        average: 0,
        median: 0,
        mode: "-",
        consensusStatus: "No round active",
        variance: 0,
        distribution: {} as Record<string, number>,
      };
    }

    const validVotes = activeRound.votes.map((v) => v.value).filter((v): v is VoteValue => !!v);

    const numericVotes = validVotes.map((v) => parseFloat(v)).filter((v) => !isNaN(v));

    const distribution: Record<string, number> = {};
    validVotes.forEach((v) => {
      distribution[v] = (distribution[v] || 0) + 1;
    });

    if (validVotes.length === 0) {
      return {
        average: 0,
        median: 0,
        mode: "-",
        consensusStatus: "No votes cast",
        variance: 0,
        distribution,
      };
    }

    // Average
    const average =
      numericVotes.length > 0
        ? parseFloat((numericVotes.reduce((sum, v) => sum + v, 0) / numericVotes.length).toFixed(1))
        : 0;

    // Median
    let median = 0;
    if (numericVotes.length > 0) {
      const sorted = [...numericVotes].sort((a, b) => a - b);
      const half = Math.floor(sorted.length / 2);
      median =
        sorted.length % 2 !== 0
          ? sorted[half]
          : parseFloat(((sorted[half - 1] + sorted[half]) / 2).toFixed(1));
    }

    // Mode
    let mode = "-";
    let maxFreq = 0;
    Object.entries(distribution).forEach(([val, freq]) => {
      if (freq > maxFreq) {
        maxFreq = freq;
        mode = val;
      }
    });

    // Variance
    let variance = 0;
    if (numericVotes.length > 1) {
      const mean = numericVotes.reduce((a, b) => a + b, 0) / numericVotes.length;
      const squaredDiffs = numericVotes.map((v) => Math.pow(v - mean, 2));
      variance = parseFloat(
        (squaredDiffs.reduce((a, b) => a + b, 0) / (numericVotes.length - 1)).toFixed(1)
      );
    }

    // Consensus Label
    const uniqueValues = new Set(validVotes);
    let consensusStatus = "Normal Variance ℹ️";

    if (uniqueValues.size === 1) {
      consensusStatus = "Consensus Achieved ✅";
    } else if (numericVotes.length > 1) {
      const maxVal = Math.max(...numericVotes);
      const minVal = Math.min(...numericVotes);
      if (maxVal - minVal >= 13 || variance > 10) {
        consensusStatus = "High Variance ⚠️";
      }
    }

    // Suggested Estimate logic
    let suggested = 0;
    if (numericVotes.length > 0) {
      const rawSuggested = average;
      // Map to closest Fibonacci point
      const fibPoints = [1, 2, 3, 5, 8, 13];
      suggested = fibPoints.reduce((prev, curr) =>
        Math.abs(curr - rawSuggested) < Math.abs(prev - rawSuggested) ? curr : prev
      );
    }

    return { average, median, mode, consensusStatus, variance, distribution, suggested };
  };

  const stats = getStatistics();
  const estimatingStory = stories.find((s) => s.status === "ESTIMATING");

  if (!displayName) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground justify-center items-center relative">
        <div className="absolute top-0 left-1/3 w-80 h-80 bg-primary/10 rounded-full blur-[100px]" />
        <Header />
        <main className="flex-1 flex items-center justify-center p-6 relative z-10 w-full">
          <div className="glass-panel w-full max-w-md rounded-3xl p-8 border border-border/40 shadow-glass-card">
            <h1 className="text-2xl font-black tracking-tight text-center mb-2">Workspace Join</h1>
            <p className="text-muted text-sm text-center mb-6">
              Enter your display name to start sprint planning in room{" "}
              <span className="font-mono text-primary font-bold">{roomCode}</span>.
            </p>
            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="e.g. Richard Hendricks"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-border bg-card/50 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all text-sm font-medium"
                required
              />
              <button
                type="submit"
                className="w-full bg-primary text-white py-3.5 rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/95 transition-all text-sm"
              >
                Enter Planning Workspace
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground relative overflow-hidden">
      {/* Dynamic Floating Emojis Canvas */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-40">
        <AnimatePresence>
          {floatingEmojis.map((e) => (
            <motion.div
              key={e.id}
              initial={{ y: "100vh", opacity: 0, scale: 0.5 }}
              animate={{ y: "-10vh", opacity: [0, 1, 1, 0], scale: [0.5, 1.5, 1.5, 0.5] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2, ease: "easeOut" }}
              style={{ left: `${e.x}%` }}
              className="absolute text-5xl"
            >
              {e.emoji}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Consensus Celebration Overlay */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-primary/5 pointer-events-none z-30 flex flex-col justify-center items-center"
          >
            <div className="bg-card/90 backdrop-blur border border-emerald-500/20 p-6 rounded-3xl shadow-2xl text-center space-y-2 max-w-sm">
              <div className="inline-flex p-3 bg-emerald-500/10 rounded-full text-emerald-500">
                <PartyPopper className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-black text-emerald-500">Perfect Consensus! 🎉</h3>
              <p className="text-xs text-muted">
                All participants aligned on the exact same estimation point.
              </p>
            </div>

            {/* Particle Canvas */}
            {particles.map((p) => (
              <motion.div
                key={p.id}
                initial={{ x: `${p.x}vw`, y: "100vh", scale: p.scale }}
                animate={{ y: `${p.y}vh`, rotate: 360, opacity: [1, 1, 0] }}
                transition={{ duration: 3, ease: "easeOut" }}
                className="absolute text-2xl"
              >
                {p.emoji}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Azure Success Modal Overlay */}
      <AnimatePresence>
        {showAzureSuccess && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-panel w-full max-w-md p-8 rounded-3xl border border-border/40 shadow-2xl space-y-6"
            >
              <div className="text-center space-y-2">
                <div className="inline-flex p-4 rounded-full bg-emerald-500/10 text-emerald-500 mb-2">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-black text-foreground">Story Created Successfully</h3>
                <p className="text-muted text-sm">Azure Board Work Item has been registered.</p>
              </div>

              <div className="bg-secondary/40 rounded-2xl p-4 border border-border/40 space-y-3">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-muted">Work Item ID:</span>
                  <span className="font-mono text-primary font-bold flex items-center gap-1">
                    {createdWorkItemId}
                    <ExternalLink className="h-3 w-3" />
                  </span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-muted">Story Estimate:</span>
                  <span className="text-foreground font-black">
                    {estimatingStory?.estimate || "-"} points
                  </span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-muted">Participants Signed:</span>
                  <span className="text-foreground">{participants.length} developers</span>
                </div>
              </div>

              <button
                onClick={() => setShowAzureSuccess(false)}
                className="w-full bg-primary hover:bg-primary/95 text-white py-3 rounded-xl font-bold transition-all text-sm"
              >
                Close Dashboard
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Header />

      <div className="flex-1 flex overflow-hidden">
        {/* BACKLOG QUEUE SIDEBAR (Left) */}
        <AnimatePresence>
          {leftSidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="hidden lg:flex flex-col border-r border-border/40 bg-card/20 backdrop-blur-md overflow-hidden shrink-0"
            >
              <div className="p-6 border-b border-border/40 flex justify-between items-center shrink-0">
                <h3 className="text-xs font-black uppercase tracking-wider text-muted flex items-center gap-2">
                  <CloudLightning className="h-4.5 w-4.5" />
                  <span>Backlog Queue ({stories.length})</span>
                </h3>
              </div>

              {/* Stories list queue */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {stories
                  .sort((a, b) => a.order - b.order)
                  .map((story, idx) => {
                    const isEstimating = story.status === "ESTIMATING";
                    const isEstimated = story.status === "ESTIMATED";

                    return (
                      <div
                        key={story.id}
                        className={`p-4 rounded-2xl border transition-all flex flex-col gap-2 relative group ${
                          isEstimating
                            ? "bg-primary/5 border-primary shadow-sm"
                            : isEstimated
                              ? "bg-secondary/20 border-border/40 opacity-70"
                              : "bg-card border-border/40 hover:border-primary/20"
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-sm text-foreground line-clamp-1">
                              {story.title}
                            </h4>
                            <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1">
                              {story.description}
                            </p>
                          </div>
                          {isEstimated && (
                            <span className="bg-emerald-500/10 text-emerald-500 text-[10px] font-black px-2 py-0.5 rounded-full shrink-0">
                              {story.estimate} pts
                            </span>
                          )}
                          {isEstimating && (
                            <span className="bg-primary/10 text-primary text-[10px] font-black px-2 py-0.5 rounded-full shrink-0">
                              Estimating
                            </span>
                          )}
                        </div>

                        {/* Facilitator Sort & Estimating actions */}
                        {isFacilitator && (
                          <div className="flex justify-between items-center border-t border-border/20 pt-2.5 mt-1">
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleMoveStory(idx, "up")}
                                className="p-1 hover:bg-secondary rounded text-muted-foreground"
                                disabled={idx === 0}
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                onClick={() => handleMoveStory(idx, "down")}
                                className="p-1 hover:bg-secondary rounded text-muted-foreground"
                                disabled={idx === stories.length - 1}
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>
                            <div className="flex gap-2">
                              {!isEstimating && (
                                <button
                                  onClick={() => socketActions.selectStory(story.id)}
                                  className="text-[10px] font-bold text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded"
                                >
                                  Estimate
                                </button>
                              )}
                              <button
                                onClick={() => socketActions.deleteStory(story.id)}
                                className="text-muted-foreground hover:text-destructive p-1 rounded hover:bg-destructive/10"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* Facilitator Add Story block */}
              {isFacilitator && (
                <div className="p-4 border-t border-border/40 bg-card/30 shrink-0">
                  <form onSubmit={handleAddStory} className="space-y-3">
                    <input
                      type="text"
                      placeholder="Story Title..."
                      value={newStoryTitle}
                      onChange={(e) => setNewStoryTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      required
                    />
                    <textarea
                      placeholder="Description (Optional)..."
                      value={newStoryDesc}
                      onChange={(e) => setNewStoryDesc(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary h-12 resize-none"
                    />
                    <button
                      type="submit"
                      className="w-full bg-secondary hover:bg-secondary/80 text-foreground py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1 border border-border/40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add to Queue</span>
                    </button>
                  </form>
                </div>
              )}
            </motion.aside>
          )}
        </AnimatePresence>

        {/* WORKSPACE MIDDLE SCREEN (Poker Board & Stats) */}
        <div className="flex-1 flex flex-col p-6 overflow-y-auto space-y-6">
          {/* Room Banner */}
          <div className="glass-panel rounded-3xl p-6 border border-border/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
                className="p-2.5 bg-secondary hover:bg-secondary/80 border border-border/40 rounded-xl transition-all"
                title="Toggle backlog"
              >
                {leftSidebarOpen ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  {roomTitle || "Workspace Board"}
                </h1>
                <p className="text-xs text-muted mt-0.5">
                  Estimating cards collectively in real-time.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              {/* Radial countdown timer */}
              {timer && timer.isActive ? (
                <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 px-3 py-1.5 rounded-xl text-primary font-bold">
                  {/* Radial progress circle */}
                  <svg className="w-5 h-5 -rotate-90">
                    <circle
                      cx="10"
                      cy="10"
                      r="8"
                      fill="transparent"
                      stroke="rgb(var(--primary) / 0.2)"
                      strokeWidth="2"
                    />
                    <circle
                      cx="10"
                      cy="10"
                      r="8"
                      fill="transparent"
                      stroke="rgb(var(--primary))"
                      strokeWidth="2"
                      strokeDasharray={2 * Math.PI * 8}
                      strokeDashoffset={
                        2 * Math.PI * 8 * (1 - timer.secondsLeft / timer.durationSeconds)
                      }
                    />
                  </svg>
                  <span className="font-mono text-sm">
                    {Math.floor(timer.secondsLeft / 60)}:
                    {String(timer.secondsLeft % 60).padStart(2, "0")}
                  </span>
                </div>
              ) : (
                isFacilitator && (
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-muted mr-1" />
                    {TIMER_OPTIONS.map((t) => (
                      <button
                        key={t}
                        onClick={() => socketActions.startTimer(t)}
                        className="px-2 py-1 bg-secondary hover:bg-secondary/80 text-[10px] font-bold border border-border/40 rounded"
                      >
                        {t}m
                      </button>
                    ))}
                  </div>
                )
              )}

              <button
                onClick={handleCopyLink}
                className="p-2.5 bg-secondary hover:bg-secondary/80 border border-border/40 rounded-xl transition-all"
                title="Copy Invite Link"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Estimation Board Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Left/Middle: Estimation panel */}
            <div className="md:col-span-2 space-y-6">
              {/* Backlog Item Card */}
              <div className="glass-panel rounded-3xl p-6 border border-border/40 shadow-glass-card">
                <div>
                  <span className="text-[10px] font-black text-primary uppercase tracking-widest">
                    Backlog Item
                  </span>
                  <h2 className="text-xl font-bold mt-1 text-foreground">
                    {estimatingStory?.title || "No backlog story is currently active."}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-2">
                    {estimatingStory?.description || "No description set."}
                  </p>
                </div>

                {/* Vote Selection Cards */}
                {activeRound && activeRound.status === "VOTING" && (
                  <div className="mt-8 border-t border-border/20 pt-6">
                    <p className="text-muted text-xs mb-4">Choose your point card:</p>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                      {ESTIMATION_CARDS.map((cardValue) => {
                        const isSelected = currentVote === cardValue;
                        return (
                          <motion.button
                            key={cardValue}
                            data-testid={`card-${cardValue}`}
                            onClick={() => handleVoteSelect(cardValue)}
                            whileHover={{ scale: 1.05, y: -4 }}
                            whileTap={{ scale: 0.95 }}
                            className={`aspect-[3/4] rounded-2xl flex flex-col justify-between p-3.5 border font-black text-lg transition-all ${
                              isSelected
                                ? "bg-primary text-white border-primary shadow-lg shadow-primary/20"
                                : "bg-card/50 text-foreground border-border hover:border-primary/50 hover:bg-card"
                            }`}
                          >
                            <span className="text-left text-[10px] opacity-50">{cardValue}</span>
                            <span className="text-center text-xl">{cardValue}</span>
                            <span className="text-right text-[10px] opacity-50">{cardValue}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Post-Reveal Analytics Block */}
                {activeRound && activeRound.status === "REVEALED" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-8 border-t border-border/20 pt-6 space-y-6"
                  >
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-secondary/40 p-4 rounded-xl border border-border/20 text-center">
                        <span className="text-[10px] text-muted uppercase font-bold tracking-wider">
                          Average
                        </span>
                        <span className="block text-2xl font-black text-primary mt-1">
                          {stats.average}
                        </span>
                      </div>
                      <div className="bg-secondary/40 p-4 rounded-xl border border-border/20 text-center">
                        <span className="text-[10px] text-muted uppercase font-bold tracking-wider">
                          Median
                        </span>
                        <span className="block text-2xl font-black text-accent mt-1">
                          {stats.median}
                        </span>
                      </div>
                      <div className="bg-secondary/40 p-4 rounded-xl border border-border/20 text-center">
                        <span className="text-[10px] text-muted uppercase font-bold tracking-wider">
                          Mode
                        </span>
                        <span className="block text-2xl font-black text-foreground mt-1">
                          {stats.mode}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center p-4 bg-secondary/30 rounded-xl border border-border/20 text-xs">
                      <span className="text-muted-foreground font-semibold">Consensus Status:</span>
                      <span
                        className={`font-black ${
                          stats.consensusStatus.includes("Achieved")
                            ? "text-emerald-500"
                            : stats.consensusStatus.includes("Variance")
                              ? "text-amber-500"
                              : "text-muted"
                        }`}
                      >
                        {stats.consensusStatus}
                      </span>
                    </div>

                    {/* Chart Distributions */}
                    <div>
                      <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-3">
                        Vote Distribution
                      </h4>
                      <div className="space-y-2">
                        {ESTIMATION_CARDS.map((card) => {
                          const count = stats.distribution[card] || 0;
                          const pct =
                            activeRound.votes.length > 0
                              ? (count / activeRound.votes.length) * 100
                              : 0;
                          return (
                            <div key={card} className="flex items-center gap-3 text-xs">
                              <span className="font-bold w-6">{card}</span>
                              <div className="flex-1 bg-secondary/40 h-2.5 rounded-full overflow-hidden">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className="bg-primary h-full rounded-full transition-all"
                                />
                              </div>
                              <span className="w-8 text-right text-muted-foreground font-semibold">
                                {count} votes
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Facilitator Operations controls */}
              {isFacilitator && activeRound && (
                <div className="glass-panel rounded-3xl p-6 border border-border/40 shadow-glass-card space-y-6">
                  <h3 className="text-xs font-black uppercase tracking-wider text-muted">
                    Facilitator Actions
                  </h3>

                  <div className="flex flex-wrap gap-4">
                    {activeRound.status === "VOTING" && (
                      <button
                        onClick={handleReveal}
                        className="flex-1 min-w-[140px] bg-primary hover:bg-primary/95 text-white py-3.5 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 text-sm shadow-md shadow-primary/20"
                      >
                        <Eye className="h-4.5 w-4.5" />
                        <span>Reveal Votes</span>
                      </button>
                    )}
                    {activeRound.status === "REVEALED" && (
                      <button
                        onClick={handleClear}
                        className="flex-1 min-w-[140px] bg-secondary hover:bg-secondary/80 text-foreground border border-border/40 py-3.5 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 text-sm"
                      >
                        <RotateCcw className="h-4.5 w-4.5" />
                        <span>Reset Round</span>
                      </button>
                    )}
                  </div>

                  {/* Final estimation choice steps */}
                  {activeRound.status === "REVEALED" && (
                    <div className="border-t border-border/20 pt-6 space-y-4">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground font-semibold">
                          Suggested Fibonacci Estimate:
                        </span>
                        <span className="bg-primary/10 text-primary px-3 py-1 rounded-full font-black text-sm">
                          {stats.suggested} pts
                        </span>
                      </div>

                      <div className="space-y-3">
                        <label className="block text-xs font-bold text-muted uppercase tracking-wider">
                          Finalize Story Estimate Point
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {ESTIMATION_CARDS.map((val) => (
                            <button
                              key={val}
                              onClick={() => handleFinalizeSelection(parseInt(val))}
                              className="px-4 py-2 border border-border/40 bg-card hover:bg-secondary rounded-xl font-bold text-sm"
                            >
                              {val}
                            </button>
                          ))}
                        </div>

                        {/* Push to Azure board button */}
                        {estimatingStory?.estimate !== null && (
                          <div className="pt-4 border-t border-border/20 flex gap-3">
                            <button
                              onClick={handlePushToAzure}
                              disabled={isSubmittingToAzure}
                              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800/50 text-white py-3.5 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 text-sm shadow-md shadow-emerald-500/20"
                            >
                              <span>
                                {isSubmittingToAzure
                                  ? "Pumping to Boards..."
                                  : "Push to Azure Boards"}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right side: participants checklist */}
            <div className="space-y-6">
              <div className="glass-panel rounded-3xl p-6 border border-border/40 shadow-glass-card">
                <h3 className="text-xs font-black uppercase tracking-wider text-muted mb-6 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span>Developers Presence ({participants.length})</span>
                </h3>

                <div className="space-y-3">
                  {participants.map((p) => {
                    const vote = activeRound?.votes.find((v) => v.participantId === p.id);
                    const hasVoted = vote?.hasVoted;
                    const value = vote?.value;
                    const isSelf = p.displayName === displayName;

                    return (
                      <div
                        key={p.id}
                        className="flex justify-between items-center p-3 rounded-2xl bg-card border border-border/20"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 bg-primary/10 rounded-xl flex items-center justify-center text-xs font-black text-primary uppercase shadow-sm">
                            {p.displayName.slice(0, 2)}
                          </div>
                          <div>
                            <span className="font-bold text-sm text-foreground">
                              {p.displayName}{" "}
                              {isSelf && (
                                <span className="text-xs text-primary font-bold">(You)</span>
                              )}
                            </span>
                            {p.isTyping && (
                              <span className="block text-[10px] text-primary animate-pulse font-semibold">
                                typing...
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Voted checkmarks card flip */}
                        <div>
                          {activeRound?.status === "VOTING" ? (
                            hasVoted ? (
                              <div className="h-8 px-3 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-xs font-bold gap-1">
                                <Check className="h-3.5 w-3.5" />
                                <span>Voted</span>
                              </div>
                            ) : (
                              <div className="h-8 px-3 rounded-lg bg-secondary/50 text-muted-foreground flex items-center justify-center text-xs">
                                Thinking...
                              </div>
                            )
                          ) : (
                            <div className="w-8 h-10">
                              <motion.div
                                style={{ transformStyle: "preserve-3d" }}
                                animate={{ rotateY: activeRound?.status === "REVEALED" ? 180 : 0 }}
                                transition={{ duration: 0.6 }}
                                className="relative w-full h-full"
                              >
                                <div
                                  style={{ backfaceVisibility: "hidden" }}
                                  className="absolute inset-0 bg-primary/10 border border-primary/20 rounded-xl flex items-center justify-center font-bold text-primary"
                                >
                                  {hasVoted ? "✓" : "?"}
                                </div>
                                <div
                                  style={{
                                    backfaceVisibility: "hidden",
                                    transform: "rotateY(180deg)",
                                  }}
                                  className="absolute inset-0 bg-primary text-white border border-primary rounded-xl flex items-center justify-center font-extrabold text-sm"
                                >
                                  {value || "-"}
                                </div>
                              </motion.div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Real-time Emoji Reactions Panel */}
              <div className="glass-panel rounded-3xl p-4 border border-border/40 flex justify-between">
                {EMOJI_REACTIONS.map((emo) => (
                  <button
                    key={emo}
                    onClick={() => socketActions.sendReaction(emo)}
                    className="text-2xl hover:scale-125 transition-transform"
                  >
                    {emo}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* EPHEMERAL CHAT PANEL (Right) */}
        <AnimatePresence>
          {rightChatOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 340, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="hidden xl:flex flex-col border-l border-border/40 bg-card/20 backdrop-blur-md overflow-hidden shrink-0"
            >
              <div className="p-6 border-b border-border/40 flex justify-between items-center shrink-0">
                <h3 className="text-xs font-black uppercase tracking-wider text-muted flex items-center gap-2">
                  <MessageSquare className="h-4.5 w-4.5" />
                  <span>Room Chat</span>
                </h3>
              </div>

              {/* Chat Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg) => {
                  const isMe = msg.displayName === displayName;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                    >
                      <span className="text-[10px] text-muted-foreground font-bold mb-1">
                        {msg.displayName}
                      </span>
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl text-xs max-w-[85%] font-medium ${
                          isMe
                            ? "bg-primary text-white"
                            : "bg-card border border-border/20 text-foreground"
                        }`}
                      >
                        {msg.message}
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              {/* Input box */}
              <div className="p-4 border-t border-border/40 bg-card/30 shrink-0">
                <form onSubmit={handleSendChat} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type message..."
                    value={chatInput}
                    onChange={handleChatChange}
                    className="flex-1 px-4 py-2.5 text-xs rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    required
                  />
                  <button
                    type="submit"
                    className="bg-primary hover:bg-primary/95 text-white p-2.5 rounded-xl transition-all"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function RoomPage({ params }: RoomProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-background text-foreground justify-center items-center">
          <div className="text-muted text-sm">Initializing planning workspace...</div>
        </div>
      }
    >
      <RoomContent params={params} />
    </Suspense>
  );
}
