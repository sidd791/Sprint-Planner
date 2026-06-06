import { IVotingRoundRepository } from "../../domain/repositories/IVotingRoundRepository";
import { IVoteRepository } from "../../domain/repositories/IVoteRepository";
import { IRoomRepository } from "@/modules/room/domain/repositories/IRoomRepository";

export interface RoundHistoryItem {
  id: string;
  title: string;
  status: string;
  createdAt: Date;
  average: number;
  voteCount: number;
}

export class GetRoundHistoryUseCase {
  constructor(
    private readonly roomRepository: IRoomRepository,
    private readonly roundRepository: IVotingRoundRepository,
    private readonly voteRepository: IVoteRepository
  ) {}

  /**
   * Action executor to fetch past revealed/completed round stats for a room.
   */
  public async execute(roomCode: string): Promise<RoundHistoryItem[]> {
    const room = await this.roomRepository.findByCode(roomCode);
    if (!room) {
      throw new Error("Room not found");
    }

    const rounds = await this.roundRepository.findByRoomId(room.id);
    // Include both COMPLETED and REVEALED in historical sidebar
    const completedRounds = rounds.filter(
      (r) => r.status === "COMPLETED" || r.status === "REVEALED"
    );

    const historyItems: RoundHistoryItem[] = [];

    for (const round of completedRounds) {
      const votes = await this.voteRepository.findByRoundId(round.id);
      const numericVotes = votes.map((v) => parseFloat(v.value)).filter((v) => !isNaN(v));

      const average =
        numericVotes.length > 0
          ? parseFloat(
              (numericVotes.reduce((sum, val) => sum + val, 0) / numericVotes.length).toFixed(1)
            )
          : 0;

      historyItems.push({
        id: round.id,
        title: round.title,
        status: round.status,
        createdAt: round.createdAt,
        average,
        voteCount: votes.length,
      });
    }

    return historyItems;
  }
}
