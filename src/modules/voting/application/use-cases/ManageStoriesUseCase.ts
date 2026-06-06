import { Story, StoryStatus } from "../../domain/entities/Story";
import { IStoryRepository } from "../../domain/repositories/IStoryRepository";

export class ManageStoriesUseCase {
  constructor(private readonly storyRepository: IStoryRepository) {}

  /**
   * Add a new story to the room backlog.
   */
  public async addStory(roomId: string, title: string, description?: string): Promise<Story> {
    const existing = await this.storyRepository.findByRoomId(roomId);
    const order = existing.length;

    const story = Story.create({
      roomId,
      title,
      description,
      status: "PENDING",
      order,
    });

    await this.storyRepository.save(story);
    return story;
  }

  /**
   * Edit story details.
   */
  public async editStory(storyId: string, title: string, description?: string): Promise<Story> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) throw new Error("Story not found");

    const updatedStory = Story.create({
      id: story.id,
      roomId: story.roomId,
      title,
      description: description !== undefined ? description : story.description,
      status: story.status,
      estimate: story.estimate,
      azureWorkItemId: story.azureWorkItemId,
      order: story.order,
      createdAt: story.createdAt,
    });

    await this.storyRepository.save(updatedStory);
    return updatedStory;
  }

  /**
   * Delete story.
   */
  public async deleteStory(storyId: string): Promise<void> {
    await this.storyRepository.delete(storyId);
  }

  /**
   * Reorder stories.
   */
  public async reorderStories(roomId: string, storyIds: string[]): Promise<void> {
    await this.storyRepository.reorder(roomId, storyIds);
  }

  /**
   * Set a story's status to ESTIMATING to target it for voting.
   */
  public async selectStoryForEstimation(storyId: string): Promise<Story> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) throw new Error("Story not found");

    const updatedStory = Story.create({
      id: story.id,
      roomId: story.roomId,
      title: story.title,
      description: story.description,
      status: "ESTIMATING",
      estimate: story.estimate,
      azureWorkItemId: story.azureWorkItemId,
      order: story.order,
      createdAt: story.createdAt,
    });

    await this.storyRepository.save(updatedStory);
    return updatedStory;
  }

  /**
   * Complete the estimation of a story, updating its point estimate.
   */
  public async finalizeEstimate(storyId: string, estimate: number): Promise<Story> {
    const story = await this.storyRepository.findById(storyId);
    if (!story) throw new Error("Story not found");

    const updatedStory = Story.create({
      id: story.id,
      roomId: story.roomId,
      title: story.title,
      description: story.description,
      status: "ESTIMATED",
      estimate,
      azureWorkItemId: story.azureWorkItemId,
      order: story.order,
      createdAt: story.createdAt,
    });

    await this.storyRepository.save(updatedStory);
    return updatedStory;
  }
}
