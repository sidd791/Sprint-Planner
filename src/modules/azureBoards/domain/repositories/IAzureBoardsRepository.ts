export interface CreateWorkItemInput {
  title: string;
  description: string;
  storyPoints: number;
  roomId: string;
  participants: string[];
  voteStatistics: {
    average: number;
    median: number;
    mode: string;
    consensus: string;
  };
}

export interface IAzureBoardsRepository {
  createWorkItem(input: CreateWorkItemInput): Promise<{ workItemId: string }>;
}
