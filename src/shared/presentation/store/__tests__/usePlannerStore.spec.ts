import { describe, it, expect, beforeEach } from "vitest";
import { usePlannerStore } from "../usePlannerStore";

describe("usePlannerStore", () => {
  beforeEach(() => {
    usePlannerStore.getState().reset();
  });

  it("should initialize with empty default state", () => {
    const state = usePlannerStore.getState();
    expect(state.isConnected).toBe(false);
    expect(state.roomCode).toBeNull();
    expect(state.participants).toEqual([]);
    expect(state.activeRound).toBeNull();
  });

  it("should update connection status via action", () => {
    usePlannerStore.getState().setConnectionStatus(true);
    expect(usePlannerStore.getState().isConnected).toBe(true);
  });

  it("should update full room state via action", () => {
    usePlannerStore.getState().setRoomState({
      roomCode: "SPR999",
      title: "Sprint 26 Grooming",
      participants: [
        { id: "1", displayName: "Alice" },
        { id: "2", displayName: "Bob" },
      ],
      activeRound: {
        id: "round-10",
        title: "Test Task",
        status: "VOTING",
        votes: [{ participantId: "1", hasVoted: true }],
      },
    });

    const state = usePlannerStore.getState();
    expect(state.roomCode).toBe("SPR999");
    expect(state.roomTitle).toBe("Sprint 26 Grooming");
    expect(state.participants).toHaveLength(2);
    expect(state.activeRound?.title).toBe("Test Task");
  });
});
