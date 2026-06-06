import { VotingRound } from "../../domain/entities/VotingRound";
import { IVotingRoundRepository } from "../../domain/repositories/IVotingRoundRepository";
import { IVoteRepository } from "../../domain/repositories/IVoteRepository";

export class ManageRoundUseCase {
  constructor(
    private readonly roundRepository: IVotingRoundRepository,
    private readonly voteRepository: IVoteRepository
  ) {}

  /**
   * Start a new estimation round. Completes any currently active round in the room.
   */
  public async startRound(roomId: string, title: string): Promise<VotingRound> {
    const active = await this.roundRepository.findActiveByRoomId(roomId);
    if (active) {
      const completedRound = VotingRound.create({
        id: active.id,
        roomId: active.roomId,
        title: active.title,
        status: "COMPLETED",
        createdAt: active.createdAt,
      });
      await this.roundRepository.save(completedRound);
    }

    const newRound = VotingRound.create({
      roomId,
      title,
      status: "VOTING",
    });

    await this.roundRepository.save(newRound);
    return newRound;
  }

  /**
   * Reveals votes for a round.
   */
  public async revealRound(roundId: string): Promise<VotingRound> {
    const round = await this.roundRepository.findById(roundId);
    if (!round) {
      throw new Error("Voting round not found");
    }

    const revealedRound = VotingRound.create({
      id: round.id,
      roomId: round.roomId,
      title: round.title,
      status: "REVEALED",
      createdAt: round.createdAt,
    });

    await this.roundRepository.save(revealedRound);
    return revealedRound;
  }

  /**
   * Clears all votes in a round and sets it back to VOTING.
   */
  public async clearRound(roundId: string): Promise<VotingRound> {
    const round = await this.roundRepository.findById(roundId);
    if (!round) {
      throw new Error("Voting round not found");
    }

    await this.voteRepository.clearRoundVotes(roundId);

    const resetRound = VotingRound.create({
      id: round.id,
      roomId: round.roomId,
      title: round.title,
      status: "VOTING",
      createdAt: round.createdAt,
    });

    await this.roundRepository.save(resetRound);
    return resetRound;
  }
}
