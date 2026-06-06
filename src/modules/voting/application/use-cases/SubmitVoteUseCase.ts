import { Vote } from "../../domain/entities/Vote";
import { IVoteRepository } from "../../domain/repositories/IVoteRepository";

export interface SubmitVoteInput {
  roundId: string;
  participantId: string;
  value: string;
}

export interface SubmitVoteOutput {
  id: string;
  roundId: string;
  participantId: string;
  value: string;
  votedAt: Date;
}

export class SubmitVoteUseCase {
  constructor(private readonly voteRepository: IVoteRepository) {}

  /**
   * Action executor to submit a new or replace an existing vote for a round.
   */
  public async execute(input: SubmitVoteInput): Promise<SubmitVoteOutput> {
    const existingVote = await this.voteRepository.findByRoundAndParticipant(
      input.roundId,
      input.participantId
    );

    const vote = Vote.create({
      id: existingVote?.id, // Keeps the same ID if it is an update
      roundId: input.roundId,
      participantId: input.participantId,
      value: input.value,
    });

    await this.voteRepository.save(vote);

    return {
      id: vote.id,
      roundId: vote.roundId,
      participantId: vote.participantId,
      value: vote.value,
      votedAt: vote.votedAt,
    };
  }
}
