import { IRoomRepository } from "../../domain/repositories/IRoomRepository";

export interface GetRoomInput {
  roomCode: string;
}

export interface GetRoomOutput {
  id: string;
  roomCode: string;
  title: string;
  createdAt: Date;
}

export class GetRoomUseCase {
  constructor(private readonly roomRepository: IRoomRepository) {}

  /**
   * Action executor to lookup room details via its code.
   */
  public async execute(input: GetRoomInput): Promise<GetRoomOutput | null> {
    const room = await this.roomRepository.findByCode(input.roomCode);
    if (!room) {
      return null;
    }

    return {
      id: room.id,
      roomCode: room.roomCode,
      title: room.title,
      createdAt: room.createdAt,
    };
  }
}
