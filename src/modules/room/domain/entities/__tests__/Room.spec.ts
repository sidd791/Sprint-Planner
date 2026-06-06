import { describe, it, expect } from "vitest";
import { Room } from "../Room";

describe("Room Domain Entity", () => {
  it("should create a room instance successfully with valid properties", () => {
    const room = Room.create({
      roomCode: "ABCD12",
      title: "Sprint 25 Grooming",
    });

    expect(room.roomCode).toBe("ABCD12");
    expect(room.title).toBe("Sprint 25 Grooming");
    expect(room.id).toBeDefined();
    expect(room.createdAt).toBeInstanceOf(Date);
  });

  it("should enforce validation and throw if roomCode is not exactly 6 characters", () => {
    expect(() =>
      Room.create({
        roomCode: "ABCD1",
        title: "Sprint 25 Grooming",
      })
    ).toThrow("Room code must be exactly 6 characters");
  });

  it("should enforce validation and throw if room title is empty", () => {
    expect(() =>
      Room.create({
        roomCode: "ABCD12",
        title: " ",
      })
    ).toThrow("Room title cannot be empty");
  });
});
