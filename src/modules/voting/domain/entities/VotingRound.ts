export type RoundStatus = "VOTING" | "REVEALED" | "COMPLETED";

export class VotingRound {
  private constructor(
    public readonly id: string,
    public readonly roomId: string,
    public readonly title: string,
    public readonly status: RoundStatus,
    public readonly createdAt: Date
  ) {}

  /**
   * Domain factory method for creating an active estimation round.
   */
  public static create(properties: {
    id?: string;
    roomId: string;
    title: string;
    status?: RoundStatus;
    createdAt?: Date;
  }): VotingRound {
    if (!properties.roomId) {
      throw new Error("Room ID is required");
    }
    if (!properties.title || !properties.title.trim()) {
      throw new Error("Round title cannot be empty");
    }

    return new VotingRound(
      properties.id || crypto.randomUUID(),
      properties.roomId,
      properties.title.trim(),
      properties.status || "VOTING",
      properties.createdAt || new Date()
    );
  }
}
