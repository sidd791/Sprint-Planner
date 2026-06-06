import { describe, it, expect, vi } from "vitest";
import { CreateAzureWorkItemUseCase } from "../CreateAzureWorkItemUseCase";
import { Room } from "@/modules/room/domain/entities/Room";
import { Story } from "@/modules/voting/domain/entities/Story";

describe("CreateAzureWorkItemUseCase", () => {
  it("should enforce validation and throw if the target story cannot be found", async () => {
    const mockRoomRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByCode: vi.fn(),
      delete: vi.fn(),
    };
    const mockParticipantRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByRoomId: vi.fn().mockResolvedValue([]),
      delete: vi.fn(),
    };
    const mockRoundRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findActiveByRoomId: vi.fn().mockResolvedValue(null),
      findByRoomId: vi.fn().mockResolvedValue([]),
      delete: vi.fn(),
    };
    const mockVoteRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByRoundId: vi.fn().mockResolvedValue([]),
      findByRoundAndParticipant: vi.fn(),
      delete: vi.fn(),
      clearRoundVotes: vi.fn(),
    };
    const mockStoryRepo = {
      findById: vi.fn().mockResolvedValue(null),
      save: vi.fn(),
      findByRoomId: vi.fn(),
      delete: vi.fn(),
      reorder: vi.fn(),
    };
    const mockAzureRepo = {
      createWorkItem: vi.fn(),
    };

    const useCase = new CreateAzureWorkItemUseCase(
      mockRoomRepo,
      mockParticipantRepo,
      mockRoundRepo,
      mockVoteRepo,
      mockStoryRepo,
      mockAzureRepo
    );

    await expect(useCase.execute({ storyId: "story-invalid", roomId: "room-1" })).rejects.toThrow(
      "Story not found"
    );
  });

  it("should successfully trigger the Azure Boards repository and set status to ESTIMATED", async () => {
    const mockRoom = Room.create({
      id: "room-1",
      roomCode: "SPR123",
      title: "Sprint Board",
      facilitatorId: "facilitator-1",
    });

    const mockStory = {
      id: "story-1",
      roomId: "room-1",
      title: "Story Title",
      description: "Story Desc",
      status: "PENDING",
      estimate: 5,
      azureWorkItemId: null,
      order: 0,
      createdAt: new Date(),
    };

    const mockRoomRepo = {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue(mockRoom),
      findByCode: vi.fn(),
      delete: vi.fn(),
    };
    const mockParticipantRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByRoomId: vi.fn().mockResolvedValue([]),
      delete: vi.fn(),
    };
    const mockRoundRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findActiveByRoomId: vi.fn().mockResolvedValue(null),
      findByRoomId: vi.fn().mockResolvedValue([]),
      delete: vi.fn(),
    };
    const mockVoteRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByRoundId: vi.fn().mockResolvedValue([]),
      findByRoundAndParticipant: vi.fn(),
      delete: vi.fn(),
      clearRoundVotes: vi.fn(),
    };
    const mockStoryRepo = {
      findById: vi.fn().mockResolvedValue(mockStory),
      save: vi.fn().mockResolvedValue(undefined),
      findByRoomId: vi.fn(),
      delete: vi.fn(),
      reorder: vi.fn(),
    };
    const mockAzureRepo = {
      createWorkItem: vi.fn().mockResolvedValue({ workItemId: "AZ-1090" }),
    };

    const useCase = new CreateAzureWorkItemUseCase(
      mockRoomRepo,
      mockParticipantRepo,
      mockRoundRepo,
      mockVoteRepo,
      mockStoryRepo,
      mockAzureRepo
    );

    const result = await useCase.execute({ storyId: "story-1", roomId: "room-1" });

    expect(result.workItemId).toBe("AZ-1090");
    expect(mockStory.status).toBe("ESTIMATED");
    expect(mockStory.azureWorkItemId).toBe("AZ-1090");
    expect(mockAzureRepo.createWorkItem).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Story Title",
        description: "Story Desc",
        storyPoints: 5,
        roomId: "room-1",
      })
    );
  });
});
