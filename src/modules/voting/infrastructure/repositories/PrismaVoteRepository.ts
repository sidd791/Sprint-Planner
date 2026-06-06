import { prisma } from "@/shared/infrastructure/database/prisma-client";
import { Vote } from "../../domain/entities/Vote";
import { IVoteRepository } from "../../domain/repositories/IVoteRepository";

export class PrismaVoteRepository implements IVoteRepository {
  /**
   * Save or update a participant's vote.
   */
  public async save(vote: Vote): Promise<void> {
    await prisma.vote.upsert({
      where: {
        roundId_participantId: {
          roundId: vote.roundId,
          participantId: vote.participantId,
        },
      },
      update: {
        value: vote.value,
      },
      create: {
        id: vote.id,
        roundId: vote.roundId,
        participantId: vote.participantId,
        value: vote.value,
        votedAt: vote.votedAt,
      },
    });
  }

  /**
   * Find vote by its id.
   */
  public async findById(id: string): Promise<Vote | null> {
    const raw = await prisma.vote.findUnique({
      where: { id },
    });
    if (!raw) return null;

    return Vote.create({
      id: raw.id,
      roundId: raw.roundId,
      participantId: raw.participantId,
      value: raw.value,
      votedAt: raw.votedAt,
    });
  }

  /**
   * Get all votes submitted in a specific round.
   */
  public async findByRoundId(roundId: string): Promise<Vote[]> {
    const rawList = await prisma.vote.findMany({
      where: { roundId },
      orderBy: { votedAt: "asc" },
    });

    return rawList.map((raw) =>
      Vote.create({
        id: raw.id,
        roundId: raw.roundId,
        participantId: raw.participantId,
        value: raw.value,
        votedAt: raw.votedAt,
      })
    );
  }

  /**
   * Find single participant's vote in a round.
   */
  public async findByRoundAndParticipant(
    roundId: string,
    participantId: string
  ): Promise<Vote | null> {
    const raw = await prisma.vote.findUnique({
      where: {
        roundId_participantId: {
          roundId,
          participantId,
        },
      },
    });
    if (!raw) return null;

    return Vote.create({
      id: raw.id,
      roundId: raw.roundId,
      participantId: raw.participantId,
      value: raw.value,
      votedAt: raw.votedAt,
    });
  }

  /**
   * Delete a vote.
   */
  public async delete(id: string): Promise<void> {
    await prisma.vote.delete({
      where: { id },
    });
  }

  /**
   * Delete all votes from a round (resetting).
   */
  public async clearRoundVotes(roundId: string): Promise<void> {
    await prisma.vote.deleteMany({
      where: { roundId },
    });
  }
}
