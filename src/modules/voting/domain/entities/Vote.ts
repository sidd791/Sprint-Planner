export class Vote {
  private constructor(
    public readonly id: string,
    public readonly roundId: string,
    public readonly participantId: string,
    public readonly value: string,
    public readonly votedAt: Date
  ) {}

  /**
   * Domain factory method for creating a participant's vote.
   */
  public static create(properties: {
    id?: string;
    roundId: string;
    participantId: string;
    value: string;
    votedAt?: Date;
  }): Vote {
    if (!properties.roundId) {
      throw new Error("Round ID is required");
    }
    if (!properties.participantId) {
      throw new Error("Participant ID is required");
    }
    if (!properties.value || !properties.value.trim()) {
      throw new Error("Vote value cannot be empty");
    }

    return new Vote(
      properties.id || crypto.randomUUID(),
      properties.roundId,
      properties.participantId,
      properties.value.trim(),
      properties.votedAt || new Date()
    );
  }
}
