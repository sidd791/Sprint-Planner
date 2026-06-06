export class Room {
  private constructor(
    public readonly id: string,
    public readonly roomCode: string,
    public readonly title: string,
    public readonly createdAt: Date,
    public readonly facilitatorId: string | null
  ) {}

  /**
   * Domain factory method for creating a Room instance with validation rules.
   */
  public static create(properties: {
    id?: string;
    roomCode: string;
    title: string;
    createdAt?: Date;
    facilitatorId?: string | null;
  }): Room {
    if (!properties.title || !properties.title.trim()) {
      throw new Error("Room title cannot be empty");
    }
    if (!properties.roomCode || properties.roomCode.trim().length !== 6) {
      throw new Error("Room code must be exactly 6 characters");
    }

    return new Room(
      properties.id || crypto.randomUUID(),
      properties.roomCode.toUpperCase().trim(),
      properties.title.trim(),
      properties.createdAt || new Date(),
      properties.facilitatorId || null
    );
  }
}
