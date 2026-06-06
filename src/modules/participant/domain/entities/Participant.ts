export class Participant {
  private constructor(
    public readonly id: string,
    public readonly roomId: string,
    public readonly displayName: string,
    public readonly joinedAt: Date
  ) {}

  /**
   * Domain factory method for creating a Participant instance.
   */
  public static create(properties: {
    id?: string;
    roomId: string;
    displayName: string;
    joinedAt?: Date;
  }): Participant {
    if (!properties.roomId) {
      throw new Error("Room ID is required");
    }
    if (!properties.displayName || !properties.displayName.trim()) {
      throw new Error("Display name cannot be empty");
    }

    return new Participant(
      properties.id || crypto.randomUUID(),
      properties.roomId,
      properties.displayName.trim(),
      properties.joinedAt || new Date()
    );
  }
}
