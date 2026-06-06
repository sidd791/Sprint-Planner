import { IAzureBoardsRepository } from "../../domain/repositories/IAzureBoardsRepository";
import { IRoomRepository } from "@/modules/room/domain/repositories/IRoomRepository";
import { IParticipantRepository } from "@/modules/participant/domain/repositories/IParticipantRepository";
import { IVotingRoundRepository } from "@/modules/voting/domain/repositories/IVotingRoundRepository";
import { IVoteRepository } from "@/modules/voting/domain/repositories/IVoteRepository";

export interface IStoryRepository {
  findById(id: string): Promise<any>;
  save(story: any): Promise<void>;
}

export interface CreateAzureWorkItemInput {
  storyId: string;
  roomId: string;
}

export class CreateAzureWorkItemUseCase {
  constructor(
    private readonly roomRepository: IRoomRepository,
    private readonly participantRepository: IParticipantRepository,
    private readonly roundRepository: IVotingRoundRepository,
    private readonly voteRepository: IVoteRepository,
    private readonly storyRepository: IStoryRepository,
    private readonly azureBoardsRepository: IAzureBoardsRepository
  ) {}

  /**
   * Action executor to push the estimated story to Azure Boards via MCP tool.
   */
  public async execute(input: CreateAzureWorkItemInput): Promise<{ workItemId: string }> {
    const story = await this.storyRepository.findById(input.storyId);
    if (!story) throw new Error("Story not found");

    const room = await this.roomRepository.findById(input.roomId);
    if (!room) throw new Error("Room not found");

    const participants = await this.participantRepository.findByRoomId(room.id);
    const round = await this.roundRepository.findActiveByRoomId(room.id);

    let stats = { average: 0, median: 0, mode: "-", consensus: "No votes" };
    const finalValue = story.estimate || 0;

    if (round) {
      const votes = await this.voteRepository.findByRoundId(round.id);
      const numericVotes = votes.map((v) => parseFloat(v.value)).filter((v) => !isNaN(v));

      const average =
        numericVotes.length > 0
          ? parseFloat((numericVotes.reduce((a, b) => a + b, 0) / numericVotes.length).toFixed(1))
          : 0;

      let median = 0;
      if (numericVotes.length > 0) {
        const sorted = [...numericVotes].sort((a, b) => a - b);
        const half = Math.floor(sorted.length / 2);
        median =
          sorted.length % 2 !== 0
            ? sorted[half]
            : parseFloat(((sorted[half - 1] + sorted[half]) / 2).toFixed(1));
      }

      const freqs: Record<string, number> = {};
      votes.forEach((v) => {
        freqs[v.value] = (freqs[v.value] || 0) + 1;
      });
      let mode = "-";
      let maxFreq = 0;
      Object.entries(freqs).forEach(([val, freq]) => {
        if (freq > maxFreq) {
          maxFreq = freq;
          mode = val;
        }
      });

      const unique = new Set(votes.map((v) => v.value));
      const consensus =
        unique.size === 1
          ? "Strong"
          : numericVotes.length > 1 && Math.max(...numericVotes) - Math.min(...numericVotes) >= 13
            ? "High Variance"
            : "Moderate";

      stats = { average, median, mode, consensus };
    }

    // Call external adapter to create work item
    const workItemResult = await this.azureBoardsRepository.createWorkItem({
      title: story.title,
      description: story.description || "",
      storyPoints: finalValue,
      roomId: room.id,
      participants: participants.map((p) => p.displayName),
      voteStatistics: stats,
    });

    // Save Azure work item ID back to the story
    story.azureWorkItemId = workItemResult.workItemId;
    story.status = "ESTIMATED";
    await this.storyRepository.save(story);

    return { workItemId: workItemResult.workItemId };
  }
}
