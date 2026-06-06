import { describe, it, expect, vi } from "vitest";
import { ManageRoundUseCase } from "../ManageRoundUseCase";
import { VotingRound } from "../../../domain/entities/VotingRound";
import { IVotingRoundRepository } from "../../../domain/repositories/IVotingRoundRepository";
import { IVoteRepository } from "../../../domain/repositories/IVoteRepository";

describe("ManageRoundUseCase", () => {
  it("should successfully start a new round", async () => {
    const mockRoundRepository: IVotingRoundRepository = {
      save: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn(),
      findActiveByRoomId: vi.fn().mockResolvedValue(null),
      findByRoomId: vi.fn(),
      delete: vi.fn(),
    };
    const mockVoteRepository: IVoteRepository = {
      save: vi.fn(),
      findById: vi.fn(),
      findByRoundId: vi.fn(),
      findByRoundAndParticipant: vi.fn(),
      delete: vi.fn(),
      clearRoundVotes: vi.fn(),
    };

    const useCase = new ManageRoundUseCase(mockRoundRepository, mockVoteRepository);
    const round = await useCase.startRound("room-1", "EST-101: Test Story");

    expect(round.roomId).toBe("room-1");
    expect(round.title).toBe("EST-101: Test Story");
    expect(round.status).toBe("VOTING");
    expect(mockRoundRepository.save).toHaveBeenCalled();
  });

  it("should reveal votes for a round", async () => {
    const activeRound = VotingRound.create({
      id: "round-1",
      roomId: "room-1",
      title: "EST-101: Test Story",
      status: "VOTING",
    });

    const mockRoundRepository: IVotingRoundRepository = {
      save: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn().mockResolvedValue(activeRound),
      findActiveByRoomId: vi.fn(),
      findByRoomId: vi.fn(),
      delete: vi.fn(),
    };
    const mockVoteRepository: IVoteRepository = {
      save: vi.fn(),
      findById: vi.fn(),
      findByRoundId: vi.fn(),
      findByRoundAndParticipant: vi.fn(),
      delete: vi.fn(),
      clearRoundVotes: vi.fn(),
    };

    const useCase = new ManageRoundUseCase(mockRoundRepository, mockVoteRepository);
    const round = await useCase.revealRound("round-1");

    expect(round.status).toBe("REVEALED");
    expect(mockRoundRepository.save).toHaveBeenCalled();
  });

  it("should clear votes and reset round status to VOTING", async () => {
    const activeRound = VotingRound.create({
      id: "round-1",
      roomId: "room-1",
      title: "EST-101: Test Story",
      status: "REVEALED",
    });

    const mockRoundRepository: IVotingRoundRepository = {
      save: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn().mockResolvedValue(activeRound),
      findActiveByRoomId: vi.fn(),
      findByRoomId: vi.fn(),
      delete: vi.fn(),
    };
    const mockVoteRepository: IVoteRepository = {
      save: vi.fn(),
      findById: vi.fn(),
      findByRoundId: vi.fn(),
      findByRoundAndParticipant: vi.fn(),
      delete: vi.fn(),
      clearRoundVotes: vi.fn().mockResolvedValue(undefined),
    };

    const useCase = new ManageRoundUseCase(mockRoundRepository, mockVoteRepository);
    const round = await useCase.clearRound("round-1");

    expect(round.status).toBe("VOTING");
    expect(mockVoteRepository.clearRoundVotes).toHaveBeenCalledWith("round-1");
    expect(mockRoundRepository.save).toHaveBeenCalled();
  });
});
