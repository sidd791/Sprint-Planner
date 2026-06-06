import { Participant } from "../entities/Participant";

export interface IParticipantRepository {
  save(participant: Participant): Promise<void>;
  findById(id: string): Promise<Participant | null>;
  findByRoomId(roomId: string): Promise<Participant[]>;
  delete(id: string): Promise<void>;
}
