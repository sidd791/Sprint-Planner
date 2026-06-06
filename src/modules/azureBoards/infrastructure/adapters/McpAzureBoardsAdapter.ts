import {
  IAzureBoardsRepository,
  CreateWorkItemInput,
} from "../../domain/repositories/IAzureBoardsRepository";
import { McpClient } from "@/modules/mcp/infrastructure/McpClient";

export class McpAzureBoardsAdapter implements IAzureBoardsRepository {
  constructor(private readonly mcpClient: McpClient) {}

  /**
   * Adapter execution communicating work item payloads directly to MCP tools.
   */
  public async createWorkItem(input: CreateWorkItemInput): Promise<{ workItemId: string }> {
    // Delegate execution to our RPC client calling the Azure Boards MCP tool
    const response = await this.mcpClient.callTool("create_azure_work_item", {
      title: input.title,
      description: input.description,
      storyPoints: input.storyPoints,
      roomId: input.roomId,
      participants: input.participants,
      voteStatistics: input.voteStatistics,
    });

    if (response.isError) {
      throw new Error(response.content?.[0]?.text || "Failed to create Azure Work Item via MCP");
    }

    const payloadText = response.content?.[0]?.text;
    if (!payloadText) {
      throw new Error("Empty response payload from Azure Board MCP server.");
    }

    try {
      const data = JSON.parse(payloadText);
      if (!data.workItemId) {
        throw new Error("Missing workItemId inside parsed MCP result.");
      }
      return { workItemId: data.workItemId };
    } catch {
      // Direct string fallback
      return { workItemId: payloadText.trim() };
    }
  }
}
