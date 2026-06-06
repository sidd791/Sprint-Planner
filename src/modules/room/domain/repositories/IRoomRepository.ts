import { Room } from "../entities/Room";

export interface IRoomRepository {
  save(room: Room): Promise<void>;
  findByCode(roomCode: string): Promise<Room | null>;
  findById(id: string): Promise<Room | null>;
  delete(id: string): Promise<void>;
}
