import { useEffect, useRef } from "react";
import { socket } from "@/shared/infrastructure/socket/socket-client";
import { usePlannerStore } from "@/shared/presentation/store/usePlannerStore";
import { VoteValue } from "@/shared/types/socket-events";

export function useRoom(
  roomCode: string,
  displayName: string | null,
  onReactionReceived?: (participantId: string, reaction: string) => void
) {
  const { setConnectionStatus, setRoomState, reset } = usePlannerStore();

  const reactionCallbackRef = useRef(onReactionReceived);
  useEffect(() => {
    reactionCallbackRef.current = onReactionReceived;
  }, [onReactionReceived]);

  useEffect(() => {
    if (!displayName) return;

    // Connect socket
    socket.connect();

    socket.on("connect", () => {
      setConnectionStatus(true);
      socket.emit("joinRoom", { roomCode, displayName });
    });

    socket.on("disconnect", () => {
      setConnectionStatus(false);
    });

    // Handle full state synchronization updates
    socket.on("roomStateUpdated", (state) => {
      setRoomState(state);
    });

    // Handle reaction events
    socket.on("reactionTriggered", ({ participantId, reaction }) => {
      reactionCallbackRef.current?.(participantId, reaction);
    });

    // Cleanup on unmount
    return () => {
      socket.emit("leaveRoom", { roomCode });
      socket.off("connect");
      socket.off("disconnect");
      socket.off("roomStateUpdated");
      socket.off("reactionTriggered");
      socket.disconnect();
      reset();
    };
  }, [roomCode, displayName, setConnectionStatus, setRoomState, reset]);

  // Estimation Card Actions
  const submitVote = (roundId: string, value: VoteValue) => {
    socket.emit("submitVote", { roomCode, roundId, value });
  };

  const revealVotes = (roundId: string) => {
    socket.emit("revealVotes", { roomCode, roundId });
  };

  const clearVotes = (roundId: string) => {
    socket.emit("clearVotes", { roomCode, roundId });
  };

  // Timer Actions
  const startTimer = (durationMinutes: number) => {
    socket.emit("startTimer", { roomCode, durationMinutes });
  };

  const extendTimer = (extendMinutes: number) => {
    socket.emit("extendTimer", { roomCode, extendMinutes });
  };

  // Backlog Queue Modifier Actions
  const addStory = (title: string, description?: string) => {
    socket.emit("addStory", { roomCode, title, description });
  };

  const editStory = (storyId: string, title: string, description?: string) => {
    socket.emit("editStory", { roomCode, storyId, title, description });
  };

  const deleteStory = (storyId: string) => {
    socket.emit("deleteStory", { roomCode, storyId });
  };

  const reorderStories = (storyIds: string[]) => {
    socket.emit("reorderStories", { roomCode, storyIds });
  };

  const selectStory = (storyId: string) => {
    socket.emit("selectStory", { roomCode, storyId });
  };

  const finalizeEstimate = (storyId: string, value: number) => {
    socket.emit("finalizeEstimate", { roomCode, storyId, value });
  };

  // Azure MCP Board Trigger
  const createAzureWorkItem = (storyId: string) => {
    socket.emit("createAzureWorkItem", { roomCode, storyId });
  };

  // Collaboration Panel Actions
  const sendReaction = (reaction: string) => {
    socket.emit("sendReaction", { roomCode, reaction });
  };

  const sendChatMessage = (message: string) => {
    socket.emit("sendChatMessage", { roomCode, message });
  };

  const setTypingStatus = (isTyping: boolean) => {
    socket.emit("setTypingStatus", { roomCode, isTyping });
  };

  return {
    submitVote,
    revealVotes,
    clearVotes,
    startTimer,
    extendTimer,
    addStory,
    editStory,
    deleteStory,
    reorderStories,
    selectStory,
    finalizeEstimate,
    createAzureWorkItem,
    sendReaction,
    sendChatMessage,
    setTypingStatus,
  };
}
