import { VotingRound } from "../entities/VotingRound";

export interface IVotingRoundRepository {
  save(round: VotingRound): Promise<void>;
  findById(id: string): Promise<VotingRound | null>;
  findActiveByRoomId(roomId: string): Promise<VotingRound | null>;
  findByRoomId(roomId: string): Promise<VotingRound[]>;
  delete(id: string): Promise<void>;
}
