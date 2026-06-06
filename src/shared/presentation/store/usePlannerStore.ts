import { create } from "zustand";
import { VoteValue } from "@/shared/types/socket-events";

export interface ParticipantState {
  id: string;
  displayName: string;
  isTyping: boolean;
}

export interface StoryState {
  id: string;
  title: string;
  description: string | null;
  status: "PENDING" | "ESTIMATING" | "ESTIMATED";
  estimate: number | null;
  azureWorkItemId: string | null;
  order: number;
}

export interface VoteState {
  participantId: string;
  value?: VoteValue;
  hasVoted: boolean;
}

export interface ActiveRoundState {
  id: string;
  title: string;
  status: "VOTING" | "REVEALED" | "COMPLETED";
  votes: VoteState[];
}

export interface TimerState {
  secondsLeft: number;
  durationSeconds: number;
  isActive: boolean;
}

export interface ChatMessageState {
  id: string;
  displayName: string;
  message: string;
  timestamp: string;
}

export interface PlannerState {
  isConnected: boolean;
  roomCode: string | null;
  roomTitle: string | null;
  displayName: string | null;
  participantId: string | null;
  facilitatorId: string | null;
  participants: ParticipantState[];
  stories: StoryState[];
  activeRound: ActiveRoundState | null;
  timer: TimerState | null;
  chatMessages: ChatMessageState[];

  // Actions
  setConnectionStatus: (status: boolean) => void;
  setRoomState: (payload: {
    roomCode: string;
    title: string;
    facilitatorId: string | null;
    participants: ParticipantState[];
    stories: StoryState[];
    activeRound: ActiveRoundState | null;
    timer: TimerState | null;
    chatMessages: ChatMessageState[];
  }) => void;
  setParticipantInfo: (displayName: string, id: string) => void;
  reset: () => void;
}

export const usePlannerStore = create<PlannerState>((set) => ({
  isConnected: false,
  roomCode: null,
  roomTitle: null,
  displayName: null,
  participantId: null,
  facilitatorId: null,
  participants: [],
  stories: [],
  activeRound: null,
  timer: null,
  chatMessages: [],

  setConnectionStatus: (isConnected) => set({ isConnected }),
  setRoomState: (payload) =>
    set({
      roomCode: payload.roomCode,
      roomTitle: payload.title,
      facilitatorId: payload.facilitatorId,
      participants: payload.participants,
      stories: payload.stories,
      activeRound: payload.activeRound,
      timer: payload.timer,
      chatMessages: payload.chatMessages,
    }),
  setParticipantInfo: (displayName, participantId) => set({ displayName, participantId }),
  reset: () =>
    set({
      isConnected: false,
      roomCode: null,
      roomTitle: null,
      displayName: null,
      participantId: null,
      facilitatorId: null,
      participants: [],
      stories: [],
      activeRound: null,
      timer: null,
      chatMessages: [],
    }),
}));
