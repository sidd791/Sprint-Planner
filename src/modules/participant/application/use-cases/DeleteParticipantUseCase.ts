import { IParticipantRepository } from "../../domain/repositories/IParticipantRepository";

export interface DeleteParticipantInput {
  id: string;
}

export class DeleteParticipantUseCase {
  constructor(private readonly participantRepository: IParticipantRepository) {}

  /**
   * Action executor to delete a participant from the repository by ID.
   */
  public async execute(input: DeleteParticipantInput): Promise<void> {
    const participant = await this.participantRepository.findById(input.id);
    if (!participant) {
      return; // Already deleted or not found
    }

    await this.participantRepository.delete(input.id);
  }
}
