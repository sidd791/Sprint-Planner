import { prisma } from "@/shared/infrastructure/database/prisma-client";
import { VotingRound, RoundStatus } from "../../domain/entities/VotingRound";
import { IVotingRoundRepository } from "../../domain/repositories/IVotingRoundRepository";

export class PrismaVotingRoundRepository implements IVotingRoundRepository {
  /**
   * Upsert a voting round model in database.
   */
  public async save(round: VotingRound): Promise<void> {
    await prisma.votingRound.upsert({
      where: { id: round.id },
      update: {
        title: round.title,
        status: round.status,
      },
      create: {
        id: round.id,
        roomId: round.roomId,
        title: round.title,
        status: round.status,
        createdAt: round.createdAt,
      },
    });
  }

  /**
   * Find voting round by unique id.
   */
  public async findById(id: string): Promise<VotingRound | null> {
    const raw = await prisma.votingRound.findUnique({
      where: { id },
    });
    if (!raw) return null;

    return VotingRound.create({
      id: raw.id,
      roomId: raw.roomId,
      title: raw.title,
      status: raw.status as RoundStatus,
      createdAt: raw.createdAt,
    });
  }

  /**
   * Find active voting round (VOTING or REVEALED) in room.
   */
  public async findActiveByRoomId(roomId: string): Promise<VotingRound | null> {
    const raw = await prisma.votingRound.findFirst({
      where: {
        roomId,
        status: {
          in: ["VOTING", "REVEALED"],
        },
      },
      orderBy: { createdAt: "desc" },
    });
    if (!raw) return null;

    return VotingRound.create({
      id: raw.id,
      roomId: raw.roomId,
      title: raw.title,
      status: raw.status as RoundStatus,
      createdAt: raw.createdAt,
    });
  }

  /**
   * List all voting rounds ever created inside a room.
   */
  public async findByRoomId(roomId: string): Promise<VotingRound[]> {
    const rawList = await prisma.votingRound.findMany({
      where: { roomId },
      orderBy: { createdAt: "desc" },
    });

    return rawList.map((raw) =>
      VotingRound.create({
        id: raw.id,
        roomId: raw.roomId,
        title: raw.title,
        status: raw.status as RoundStatus,
        createdAt: raw.createdAt,
      })
    );
  }

  /**
   * Delete a voting round.
   */
  public async delete(id: string): Promise<void> {
    await prisma.votingRound.delete({
      where: { id },
    });
  }
}
