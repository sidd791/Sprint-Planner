import { Story } from "../entities/Story";

export interface IStoryRepository {
  save(story: Story): Promise<void>;
  findById(id: string): Promise<Story | null>;
  findByRoomId(roomId: string): Promise<Story[]>;
  delete(id: string): Promise<void>;
  reorder(roomId: string, storyIds: string[]): Promise<void>;
}
