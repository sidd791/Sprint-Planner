import { Participant } from "../../domain/entities/Participant";
import { IParticipantRepository } from "../../domain/repositories/IParticipantRepository";

export interface AddParticipantInput {
  roomId: string;
  displayName: string;
}

export interface AddParticipantOutput {
  id: string;
  roomId: string;
  displayName: string;
  joinedAt: Date;
}

export class AddParticipantUseCase {
  constructor(private readonly participantRepository: IParticipantRepository) {}

  /**
   * Action executor to add a new participant to a room.
   */
  public async execute(input: AddParticipantInput): Promise<AddParticipantOutput> {
    const participant = Participant.create({
      roomId: input.roomId,
      displayName: input.displayName,
    });

    await this.participantRepository.save(participant);

    return {
      id: participant.id,
      roomId: participant.roomId,
      displayName: participant.displayName,
      joinedAt: participant.joinedAt,
    };
  }
}
