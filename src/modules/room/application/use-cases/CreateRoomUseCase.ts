import { Room } from "../../domain/entities/Room";
import { IRoomRepository } from "../../domain/repositories/IRoomRepository";

export interface CreateRoomInput {
  title: string;
}

export interface CreateRoomOutput {
  id: string;
  roomCode: string;
  title: string;
  createdAt: Date;
}

export class CreateRoomUseCase {
  constructor(private readonly roomRepository: IRoomRepository) {}

  /**
   * Action executor to create a new room with a random 6-character roomCode.
   */
  public async execute(input: CreateRoomInput): Promise<CreateRoomOutput> {
    // Scaffold 6-character room code (e.g. "XY89A1")
    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    const room = Room.create({
      title: input.title,
      roomCode,
    });

    await this.roomRepository.save(room);

    return {
      id: room.id,
      roomCode: room.roomCode,
      title: room.title,
      createdAt: room.createdAt,
    };
  }
}
