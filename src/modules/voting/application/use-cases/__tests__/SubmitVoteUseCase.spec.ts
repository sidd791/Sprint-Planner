import { describe, it, expect, vi } from "vitest";
import { SubmitVoteUseCase } from "../SubmitVoteUseCase";
import { IVoteRepository } from "../../../domain/repositories/IVoteRepository";

describe("SubmitVoteUseCase", () => {
  it("should successfully create and persist a new vote", async () => {
    const mockVoteRepository: IVoteRepository = {
      save: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn(),
      findByRoundId: vi.fn(),
      findByRoundAndParticipant: vi.fn().mockResolvedValue(null),
      delete: vi.fn(),
      clearRoundVotes: vi.fn(),
    };

    const useCase = new SubmitVoteUseCase(mockVoteRepository);
    const result = await useCase.execute({
      roundId: "round-1",
      participantId: "user-1",
      value: "8",
    });

    expect(result.roundId).toBe("round-1");
    expect(result.participantId).toBe("user-1");
    expect(result.value).toBe("8");
    expect(mockVoteRepository.save).toHaveBeenCalled();
  });

  it("should reuse the existing vote ID if a participant is updating their vote", async () => {
    const existingMockVote = {
      id: "vote-existing-123",
      roundId: "round-1",
      participantId: "user-1",
      value: "3",
      votedAt: new Date(),
    };

    const mockVoteRepository: IVoteRepository = {
      save: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn(),
      findByRoundId: vi.fn(),
      findByRoundAndParticipant: vi.fn().mockResolvedValue(existingMockVote),
      delete: vi.fn(),
      clearRoundVotes: vi.fn(),
    };

    const useCase = new SubmitVoteUseCase(mockVoteRepository);
    const result = await useCase.execute({
      roundId: "round-1",
      participantId: "user-1",
      value: "5",
    });

    expect(result.id).toBe("vote-existing-123");
    expect(result.value).toBe("5");
    expect(mockVoteRepository.save).toHaveBeenCalled();
  });
});
