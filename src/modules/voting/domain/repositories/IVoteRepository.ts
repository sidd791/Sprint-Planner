import { Vote } from "../entities/Vote";

export interface IVoteRepository {
  save(vote: Vote): Promise<void>;
  findById(id: string): Promise<Vote | null>;
  findByRoundId(roundId: string): Promise<Vote[]>;
  findByRoundAndParticipant(roundId: string, participantId: string): Promise<Vote | null>;
  delete(id: string): Promise<void>;
  clearRoundVotes(roundId: string): Promise<void>;
}
