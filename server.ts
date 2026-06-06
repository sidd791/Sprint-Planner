import express from "express";
import http from "http";
import { Server } from "socket.io";
import next from "next";
import { parse } from "url";
import {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
  VoteValue,
} from "./src/shared/types/socket-events";

// Clean Architecture Repositories
import { PrismaRoomRepository } from "./src/modules/room/infrastructure/repositories/PrismaRoomRepository";
import { PrismaParticipantRepository } from "./src/modules/participant/infrastructure/repositories/PrismaParticipantRepository";
import { PrismaVotingRoundRepository } from "./src/modules/voting/infrastructure/repositories/PrismaVotingRoundRepository";
import { PrismaVoteRepository } from "./src/modules/voting/infrastructure/repositories/PrismaVoteRepository";
import { PrismaStoryRepository } from "./src/modules/voting/infrastructure/repositories/PrismaStoryRepository";

// Clean Architecture Use Cases
import { AddParticipantUseCase } from "./src/modules/participant/application/use-cases/AddParticipantUseCase";
import { DeleteParticipantUseCase } from "./src/modules/participant/application/use-cases/DeleteParticipantUseCase";
import { SubmitVoteUseCase } from "./src/modules/voting/application/use-cases/SubmitVoteUseCase";
import { ManageRoundUseCase } from "./src/modules/voting/application/use-cases/ManageRoundUseCase";
import { ManageStoriesUseCase } from "./src/modules/voting/application/use-cases/ManageStoriesUseCase";
import { CreateAzureWorkItemUseCase } from "./src/modules/azureBoards/application/use-cases/CreateAzureWorkItemUseCase";

// Infrastructure Adapter
import { McpClient } from "./src/modules/mcp/infrastructure/McpClient";
import { McpAzureBoardsAdapter } from "./src/modules/azureBoards/infrastructure/adapters/McpAzureBoardsAdapter";
import { Room } from "./src/modules/room/domain/entities/Room";

const port = parseInt(process.env.PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

// Instantiations
const roomRepository = new PrismaRoomRepository();
const participantRepository = new PrismaParticipantRepository();
const roundRepository = new PrismaVotingRoundRepository();
const voteRepository = new PrismaVoteRepository();
const storyRepository = new PrismaStoryRepository();

const addParticipantUseCase = new AddParticipantUseCase(participantRepository);
const deleteParticipantUseCase = new DeleteParticipantUseCase(participantRepository);
const submitVoteUseCase = new SubmitVoteUseCase(voteRepository);
const manageRoundUseCase = new ManageRoundUseCase(roundRepository, voteRepository);
const manageStoriesUseCase = new ManageStoriesUseCase(storyRepository);

// Ephemeral in-memory state for timers, chats, and typing status
interface RoomSessionState {
  chatMessages: Array<{ id: string; displayName: string; message: string; timestamp: string }>;
  typingParticipants: Set<string>; // participantIds
  timer: {
    durationSeconds: number;
    secondsLeft: number;
    isActive: boolean;
    intervalId?: NodeJS.Timeout;
  } | null;
}

const roomSessions = new Map<string, RoomSessionState>();

function getOrCreateSession(roomCode: string): RoomSessionState {
  const code = roomCode.toUpperCase().trim();
  let session = roomSessions.get(code);
  if (!session) {
    session = {
      chatMessages: [],
      typingParticipants: new Set(),
      timer: null,
    };
    roomSessions.set(code, session);
  }
  return session;
}

/**
 * Broadcasts full room workspace states to all clients inside the room channel.
 */
async function broadcastRoomState(io: Server, roomCode: string) {
  try {
    const uppercaseCode = roomCode.toUpperCase().trim();
    const room = await roomRepository.findByCode(uppercaseCode);
    if (!room) return;

    const participants = await participantRepository.findByRoomId(room.id);
    const stories = await storyRepository.findByRoomId(room.id);
    const activeRound = await roundRepository.findActiveByRoomId(room.id);
    const session = getOrCreateSession(uppercaseCode);

    let activeRoundState = null;
    if (activeRound) {
      const votes = await voteRepository.findByRoundId(activeRound.id);
      activeRoundState = {
        id: activeRound.id,
        title: activeRound.title,
        status: activeRound.status,
        votes: participants.map((p) => {
          const voteItem = votes.find((v) => v.participantId === p.id);
          return {
            participantId: p.id,
            // Only expose vote values if round status is REVEALED
            value: activeRound.status === "REVEALED" ? (voteItem?.value as VoteValue) : undefined,
            hasVoted: !!voteItem,
          };
        }),
      };
    }

    io.to(uppercaseCode).emit("roomStateUpdated", {
      roomCode: room.roomCode,
      title: room.title,
      facilitatorId: room.facilitatorId,
      participants: participants.map((p) => ({
        id: p.id,
        displayName: p.displayName,
        isTyping: session.typingParticipants.has(p.id),
      })),
      stories: stories.map((s) => ({
        id: s.id,
        title: s.title,
        description: s.description,
        status: s.status,
        estimate: s.estimate,
        azureWorkItemId: s.azureWorkItemId,
        order: s.order,
      })),
      activeRound: activeRoundState,
      timer: session.timer
        ? {
            secondsLeft: session.timer.secondsLeft,
            durationSeconds: session.timer.durationSeconds,
            isActive: session.timer.isActive,
          }
        : null,
      chatMessages: session.chatMessages,
    });
  } catch (error) {
    console.error(`❌ Error in state broadcast for ${roomCode}:`, error);
  }
}

app.prepare().then(() => {
  const server = express();
  const httpServer = http.createServer(server);

  // Socket.IO configurations with typed contracts
  const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(
    httpServer,
    {
      cors: {
        origin: process.env.ALLOWED_ORIGINS?.split(",") || "http://localhost:3000",
        methods: ["GET", "POST"],
      },
    }
  );

  io.on("connection", (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join room channel
    socket.on("joinRoom", async ({ roomCode, displayName }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room) {
          socket.emit("error", { message: "Room not found" });
          return;
        }

        // Add participant record to database
        const participant = await addParticipantUseCase.execute({
          roomId: room.id,
          displayName,
        });

        // Room creator becomes Facilitator
        if (!room.facilitatorId) {
          const updatedRoom = Room.create({
            id: room.id,
            roomCode: room.roomCode,
            title: room.title,
            createdAt: room.createdAt,
            facilitatorId: participant.id,
          });
          await roomRepository.save(updatedRoom);
          console.log(
            `👑 Participant "${displayName}" set as Facilitator for room: ${uppercaseCode}`
          );
        }

        // Configure socket session context
        socket.join(uppercaseCode);
        socket.data.roomCode = uppercaseCode;
        socket.data.participantId = participant.id;
        socket.data.displayName = displayName;

        // Ensure there is at least one active round (auto-initialize default if null)
        const activeRound = await roundRepository.findActiveByRoomId(room.id);
        if (!activeRound) {
          // Initialize first default backlog story if room backlog is empty
          const roomStories = await storyRepository.findByRoomId(room.id);
          let activeStory = roomStories.find((s) => s.status === "ESTIMATING");
          if (!activeStory) {
            activeStory = await manageStoriesUseCase.addStory(
              room.id,
              "User can reset password",
              "Allow users to request password reset email and set a new password."
            );
            await manageStoriesUseCase.selectStoryForEstimation(activeStory.id);
          }
          await manageRoundUseCase.startRound(room.id, activeStory.title);
        }

        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        console.error("❌ Error in joinRoom:", err);
        socket.emit("error", { message: err.message || "Failed to join room" });
      }
    });

    // Leave room channel
    socket.on("leaveRoom", async ({ roomCode }) => {
      const { participantId, displayName } = socket.data;
      const uppercaseCode = roomCode.toUpperCase().trim();
      if (participantId) {
        try {
          // Check if leaving participant is the facilitator, promote next active user if possible
          const room = await roomRepository.findByCode(uppercaseCode);
          await deleteParticipantUseCase.execute({ id: participantId });

          if (room && room.facilitatorId === participantId) {
            const nextParticipants = await participantRepository.findByRoomId(room.id);
            const nextFacilitator = nextParticipants.find((p) => p.id !== participantId);

            const updatedRoom = Room.create({
              id: room.id,
              roomCode: room.roomCode,
              title: room.title,
              createdAt: room.createdAt,
              facilitatorId: nextFacilitator ? nextFacilitator.id : null,
            });
            await roomRepository.save(updatedRoom);
          }

          socket.leave(uppercaseCode);
          await broadcastRoomState(io, uppercaseCode);
        } catch (err) {
          console.error("❌ Error in leaveRoom:", err);
        }
      }
    });

    // Submit Vote
    socket.on("submitVote", async ({ roomCode, roundId, value }) => {
      try {
        const participantId = socket.data.participantId;
        if (!participantId) return;

        await submitVoteUseCase.execute({
          roundId,
          participantId,
          value,
        });

        await broadcastRoomState(io, roomCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to cast vote" });
      }
    });

    // Reveal Votes
    socket.on("revealVotes", async ({ roomCode, roundId }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) {
          socket.emit("error", { message: "Only the facilitator can reveal votes" });
          return;
        }

        // Cancel timer if it's active
        const session = getOrCreateSession(uppercaseCode);
        if (session.timer?.intervalId) {
          clearInterval(session.timer.intervalId);
          session.timer.isActive = false;
        }

        await manageRoundUseCase.revealRound(roundId);
        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to reveal" });
      }
    });

    // Clear Votes (Reset)
    socket.on("clearVotes", async ({ roomCode, roundId }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) {
          socket.emit("error", { message: "Only the facilitator can reset the round" });
          return;
        }

        await manageRoundUseCase.clearRound(roundId);
        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to reset" });
      }
    });

    // Start Timer (Facilitator)
    socket.on("startTimer", async ({ roomCode, durationMinutes }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) {
          socket.emit("error", { message: "Only the facilitator can start the timer" });
          return;
        }

        const session = getOrCreateSession(uppercaseCode);
        if (session.timer?.intervalId) {
          clearInterval(session.timer.intervalId);
        }

        const durationSeconds = durationMinutes * 60;
        session.timer = {
          durationSeconds,
          secondsLeft: durationSeconds,
          isActive: true,
          intervalId: undefined,
        };

        session.timer.intervalId = setInterval(async () => {
          const timerState = session.timer;
          if (!timerState) return;

          timerState.secondsLeft--;
          if (timerState.secondsLeft <= 0) {
            clearInterval(timerState.intervalId);
            timerState.isActive = false;
            timerState.secondsLeft = 0;

            // Auto-reveal votes when timer ends
            const activeRound = await roundRepository.findActiveByRoomId(room.id);
            if (activeRound && activeRound.status === "VOTING") {
              await manageRoundUseCase.revealRound(activeRound.id);
            }
          }
          await broadcastRoomState(io, uppercaseCode);
        }, 1000);

        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to configure timer" });
      }
    });

    // Extend Timer (Facilitator)
    socket.on("extendTimer", async ({ roomCode, extendMinutes }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) return;

        const session = getOrCreateSession(uppercaseCode);
        if (session.timer && session.timer.isActive) {
          session.timer.durationSeconds += extendMinutes * 60;
          session.timer.secondsLeft += extendMinutes * 60;
          await broadcastRoomState(io, uppercaseCode);
        }
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to extend timer" });
      }
    });

    // Add Story (Facilitator)
    socket.on("addStory", async ({ roomCode, title, description }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) return;

        await manageStoriesUseCase.addStory(room.id, title, description);
        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to add story" });
      }
    });

    // Edit Story (Facilitator)
    socket.on("editStory", async ({ roomCode, storyId, title, description }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) return;

        await manageStoriesUseCase.editStory(storyId, title, description);
        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to edit story" });
      }
    });

    // Delete Story (Facilitator)
    socket.on("deleteStory", async ({ roomCode, storyId }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) return;

        await manageStoriesUseCase.deleteStory(storyId);
        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to delete story" });
      }
    });

    // Reorder Stories (Facilitator)
    socket.on("reorderStories", async ({ roomCode, storyIds }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) return;

        await manageStoriesUseCase.reorderStories(room.id, storyIds);
        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to reorder stories" });
      }
    });

    // Select Story for estimation (Facilitator)
    socket.on("selectStory", async ({ roomCode, storyId }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) return;

        const session = getOrCreateSession(uppercaseCode);
        if (session.timer?.intervalId) {
          clearInterval(session.timer.intervalId);
          session.timer = null;
        }

        const story = await manageStoriesUseCase.selectStoryForEstimation(storyId);
        await manageRoundUseCase.startRound(room.id, story.title);
        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to select story" });
      }
    });

    // Finalize Estimate (Facilitator)
    socket.on("finalizeEstimate", async ({ roomCode, storyId, value }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) return;

        await manageStoriesUseCase.finalizeEstimate(storyId, value);
        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        socket.emit("error", { message: err.message || "Failed to finalize estimate" });
      }
    });

    // Create Azure Work Item (Facilitator)
    socket.on("createAzureWorkItem", async ({ roomCode, storyId }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const room = await roomRepository.findByCode(uppercaseCode);
        if (!room || room.facilitatorId !== socket.data.participantId) return;

        // Spawn local MCP server subprocess via configured command variables
        const mcpClient = new McpClient(
          process.env.MCP_SERVER_COMMAND || "",
          process.env.MCP_SERVER_ARGS?.split(",") || []
        );
        await mcpClient.connect();

        const azureRepo = new McpAzureBoardsAdapter(mcpClient);
        const createAzureWorkItemUseCase = new CreateAzureWorkItemUseCase(
          roomRepository,
          participantRepository,
          roundRepository,
          voteRepository,
          storyRepository,
          azureRepo
        );

        await createAzureWorkItemUseCase.execute({ storyId, roomId: room.id });
        mcpClient.disconnect();

        await broadcastRoomState(io, uppercaseCode);
      } catch (err: any) {
        console.error("❌ Failed to push work item via MCP:", err);
        socket.emit("error", { message: err.message || "Failed to create Azure Board Work Item" });
      }
    });

    // Ephemeral Chat Channels
    socket.on("sendChatMessage", async ({ roomCode, message }) => {
      try {
        const uppercaseCode = roomCode.toUpperCase().trim();
        const session = getOrCreateSession(uppercaseCode);
        const displayName = socket.data.displayName || "Anonymous";

        const msgObj = {
          id: Math.random().toString(),
          displayName,
          message,
          timestamp: new Date().toISOString(),
        };

        // Cache message ephemerally inside memory session
        session.chatMessages.push(msgObj);
        if (session.chatMessages.length > 50) {
          session.chatMessages.shift(); // Keep logs capped at 50 messages
        }

        await broadcastRoomState(io, uppercaseCode);
      } catch (err) {
        console.error("❌ Error in chat handler:", err);
      }
    });

    // Real-time emoji reaction emitter
    socket.on("sendReaction", ({ roomCode, reaction }) => {
      const uppercaseCode = roomCode.toUpperCase().trim();
      const participantId = socket.data.participantId;
      if (participantId) {
        io.to(uppercaseCode).emit("reactionTriggered", { participantId, reaction });
      }
    });

    // Typing Status indicators
    socket.on("setTypingStatus", async ({ roomCode, isTyping }) => {
      const uppercaseCode = roomCode.toUpperCase().trim();
      const session = getOrCreateSession(uppercaseCode);
      const participantId = socket.data.participantId;
      if (participantId) {
        if (isTyping) {
          session.typingParticipants.add(participantId);
        } else {
          session.typingParticipants.delete(participantId);
        }
        await broadcastRoomState(io, uppercaseCode);
      }
    });

    // Disconnect handler
    socket.on("disconnect", async () => {
      const { roomCode, participantId, displayName } = socket.data;
      if (participantId && roomCode) {
        console.log(`👤 Participant "${displayName}" (${participantId}) disconnected.`);
        try {
          const room = await roomRepository.findByCode(roomCode);
          await deleteParticipantUseCase.execute({ id: participantId });

          // Clean up typing status
          const session = getOrCreateSession(roomCode);
          session.typingParticipants.delete(participantId);

          // Handle facilitator handover if the host closed the connection
          if (room && room.facilitatorId === participantId) {
            const nextParticipants = await participantRepository.findByRoomId(room.id);
            const nextFacilitator = nextParticipants.find((p) => p.id !== participantId);

            const updatedRoom = Room.create({
              id: room.id,
              roomCode: room.roomCode,
              title: room.title,
              createdAt: room.createdAt,
              facilitatorId: nextFacilitator ? nextFacilitator.id : null,
            });
            await roomRepository.save(updatedRoom);
          }

          await broadcastRoomState(io, roomCode);
        } catch (err) {
          console.error("❌ Error during disconnect cleanup:", err);
        }
      }
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  // Delegate all remaining routes to Next.js App Router
  server.all("*", (req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  httpServer.listen(port, () => {
    console.log(`🚀 WealthAI Sprint Planning Workspace running on http://localhost:${port}`);
  });
});
