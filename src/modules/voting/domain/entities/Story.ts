export type StoryStatus = "PENDING" | "ESTIMATING" | "ESTIMATED";

export class Story {
  private constructor(
    public readonly id: string,
    public readonly roomId: string,
    public readonly title: string,
    public readonly description: string | null,
    public readonly status: StoryStatus,
    public readonly estimate: number | null,
    public readonly azureWorkItemId: string | null,
    public readonly order: number,
    public readonly createdAt: Date
  ) {}

  /**
   * Domain factory method for creating Story items in a backlog queue.
   */
  public static create(properties: {
    id?: string;
    roomId: string;
    title: string;
    description?: string | null;
    status?: StoryStatus;
    estimate?: number | null;
    azureWorkItemId?: string | null;
    order?: number;
    createdAt?: Date;
  }): Story {
    if (!properties.roomId) {
      throw new Error("Room ID is required");
    }
    if (!properties.title || !properties.title.trim()) {
      throw new Error("Story title is required");
    }

    return new Story(
      properties.id || crypto.randomUUID(),
      properties.roomId,
      properties.title.trim(),
      properties.description || null,
      properties.status || "PENDING",
      properties.estimate !== undefined ? properties.estimate : null,
      properties.azureWorkItemId || null,
      properties.order !== undefined ? properties.order : 0,
      properties.createdAt || new Date()
    );
  }
}
