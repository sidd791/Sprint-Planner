import { prisma } from "@/shared/infrastructure/database/prisma-client";
import { Room } from "../../domain/entities/Room";
import { IRoomRepository } from "../../domain/repositories/IRoomRepository";

export class PrismaRoomRepository implements IRoomRepository {
  /**
   * Upsert a room into the Postgres database.
   */
  public async save(room: Room): Promise<void> {
    await prisma.room.upsert({
      where: { id: room.id },
      update: {
        roomCode: room.roomCode,
        title: room.title,
        facilitatorId: room.facilitatorId,
      },
      create: {
        id: room.id,
        roomCode: room.roomCode,
        title: room.title,
        createdAt: room.createdAt,
        facilitatorId: room.facilitatorId,
      },
    });
  }

  /**
   * Find a room by its 6-character unique code.
   */
  public async findByCode(roomCode: string): Promise<Room | null> {
    const raw = await prisma.room.findUnique({
      where: { roomCode: roomCode.toUpperCase().trim() },
    });
    if (!raw) return null;

    return Room.create({
      id: raw.id,
      roomCode: raw.roomCode,
      title: raw.title,
      createdAt: raw.createdAt,
      facilitatorId: raw.facilitatorId,
    });
  }

  /**
   * Find a room by its unique id.
   */
  public async findById(id: string): Promise<Room | null> {
    const raw = await prisma.room.findUnique({
      where: { id },
    });
    if (!raw) return null;

    return Room.create({
      id: raw.id,
      roomCode: raw.roomCode,
      title: raw.title,
      createdAt: raw.createdAt,
      facilitatorId: raw.facilitatorId,
    });
  }

  /**
   * Delete a room by its id.
   */
  public async delete(id: string): Promise<void> {
    await prisma.room.delete({
      where: { id },
    });
  }
}
