import { prisma } from "@/shared/infrastructure/database/prisma-client";
import { Participant } from "../../domain/entities/Participant";
import { IParticipantRepository } from "../../domain/repositories/IParticipantRepository";

export class PrismaParticipantRepository implements IParticipantRepository {
  /**
   * Upsert participant model in database.
   */
  public async save(participant: Participant): Promise<void> {
    await prisma.participant.upsert({
      where: { id: participant.id },
      update: {
        displayName: participant.displayName,
      },
      create: {
        id: participant.id,
        roomId: participant.roomId,
        displayName: participant.displayName,
        joinedAt: participant.joinedAt,
      },
    });
  }

  /**
   * Find participant by unique id.
   */
  public async findById(id: string): Promise<Participant | null> {
    const raw = await prisma.participant.findUnique({
      where: { id },
    });
    if (!raw) return null;

    return Participant.create({
      id: raw.id,
      roomId: raw.roomId,
      displayName: raw.displayName,
      joinedAt: raw.joinedAt,
    });
  }

  /**
   * List all participants joined to a specific roomId.
   */
  public async findByRoomId(roomId: string): Promise<Participant[]> {
    const rawList = await prisma.participant.findMany({
      where: { roomId },
      orderBy: { joinedAt: "asc" },
    });

    return rawList.map((raw) =>
      Participant.create({
        id: raw.id,
        roomId: raw.roomId,
        displayName: raw.displayName,
        joinedAt: raw.joinedAt,
      })
    );
  }

  /**
   * Delete a participant from database.
   */
  public async delete(id: string): Promise<void> {
    await prisma.participant.delete({
      where: { id },
    });
  }
}
