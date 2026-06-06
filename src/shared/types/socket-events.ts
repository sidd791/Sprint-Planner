export type VoteValue = "1" | "2" | "3" | "5" | "8" | "13";

export interface ClientToServerEvents {
  joinRoom: (payload: { roomCode: string; displayName: string }) => void;
  leaveRoom: (payload: { roomCode: string }) => void;
  submitVote: (payload: { roomCode: string; roundId: string; value: VoteValue }) => void;
  revealVotes: (payload: { roomCode: string; roundId: string }) => void;
  clearVotes: (payload: { roomCode: string; roundId: string }) => void;

  // Timer Actions (Facilitator restricted)
  startTimer: (payload: { roomCode: string; durationMinutes: number }) => void;
  extendTimer: (payload: { roomCode: string; extendMinutes: number }) => void;

  // Backlog Queue Actions (Facilitator restricted)
  addStory: (payload: { roomCode: string; title: string; description?: string }) => void;
  editStory: (payload: {
    roomCode: string;
    storyId: string;
    title: string;
    description?: string;
  }) => void;
  deleteStory: (payload: { roomCode: string; storyId: string }) => void;
  reorderStories: (payload: { roomCode: string; storyIds: string[] }) => void;
  selectStory: (payload: { roomCode: string; storyId: string }) => void;
  finalizeEstimate: (payload: { roomCode: string; storyId: string; value: number }) => void;

  // Azure Work Item Actions (Facilitator restricted)
  createAzureWorkItem: (payload: { roomCode: string; storyId: string }) => void;

  // Interactive Elements
  sendReaction: (payload: { roomCode: string; reaction: string }) => void;
  sendChatMessage: (payload: { roomCode: string; message: string }) => void;
  setTypingStatus: (payload: { roomCode: string; isTyping: boolean }) => void;
}

export interface ServerToClientEvents {
  roomStateUpdated: (payload: {
    roomCode: string;
    title: string;
    facilitatorId: string | null;
    participants: Array<{ id: string; displayName: string; isTyping: boolean }>;
    stories: Array<{
      id: string;
      title: string;
      description: string | null;
      status: "PENDING" | "ESTIMATING" | "ESTIMATED";
      estimate: number | null;
      azureWorkItemId: string | null;
      order: number;
    }>;
    activeRound: {
      id: string;
      title: string;
      status: "VOTING" | "REVEALED" | "COMPLETED";
      votes: Array<{ participantId: string; value?: VoteValue; hasVoted: boolean }>;
    } | null;
    timer: {
      secondsLeft: number;
      durationSeconds: number;
      isActive: boolean;
    } | null;
    chatMessages: Array<{
      id: string;
      displayName: string;
      message: string;
      timestamp: string;
    }>;
  }) => void;
  reactionTriggered: (payload: { participantId: string; reaction: string }) => void;
  error: (payload: { message: string }) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  participantId: string;
  roomCode: string;
  displayName: string;
}
