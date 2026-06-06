import { prisma } from "@/shared/infrastructure/database/prisma-client";
import { Story, StoryStatus } from "../../domain/entities/Story";
import { IStoryRepository } from "../../domain/repositories/IStoryRepository";

export class PrismaStoryRepository implements IStoryRepository {
  /**
   * Persist or update a backlog story.
   */
  public async save(story: Story): Promise<void> {
    await prisma.story.upsert({
      where: { id: story.id },
      update: {
        title: story.title,
        description: story.description,
        status: story.status as any,
        estimate: story.estimate,
        azureWorkItemId: story.azureWorkItemId,
        order: story.order,
      },
      create: {
        id: story.id,
        roomId: story.roomId,
        title: story.title,
        description: story.description,
        status: story.status as any,
        estimate: story.estimate,
        azureWorkItemId: story.azureWorkItemId,
        order: story.order,
        createdAt: story.createdAt,
      },
    });
  }

  /**
   * Find story by unique ID.
   */
  public async findById(id: string): Promise<Story | null> {
    const raw = await prisma.story.findUnique({
      where: { id },
    });
    if (!raw) return null;

    return Story.create({
      id: raw.id,
      roomId: raw.roomId,
      title: raw.title,
      description: raw.description,
      status: raw.status as StoryStatus,
      estimate: raw.estimate,
      azureWorkItemId: raw.azureWorkItemId,
      order: raw.order,
      createdAt: raw.createdAt,
    });
  }

  /**
   * Get all stories created in a specific room, sorted by their order index.
   */
  public async findByRoomId(roomId: string): Promise<Story[]> {
    const rawList = await prisma.story.findMany({
      where: { roomId },
      orderBy: { order: "asc" },
    });

    return rawList.map((raw) =>
      Story.create({
        id: raw.id,
        roomId: raw.roomId,
        title: raw.title,
        description: raw.description,
        status: raw.status as StoryStatus,
        estimate: raw.estimate,
        azureWorkItemId: raw.azureWorkItemId,
        order: raw.order,
        createdAt: raw.createdAt,
      })
    );
  }

  /**
   * Delete a story by ID.
   */
  public async delete(id: string): Promise<void> {
    await prisma.story.delete({
      where: { id },
    });
  }

  /**
   * Atomically reorder a list of stories inside a room using a transaction.
   */
  public async reorder(roomId: string, storyIds: string[]): Promise<void> {
    await prisma.$transaction(
      storyIds.map((id, index) =>
        prisma.story.update({
          where: { id, roomId },
          data: { order: index },
        })
      )
    );
  }
}
