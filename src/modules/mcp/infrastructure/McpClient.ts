import { spawn, ChildProcessWithoutNullStreams } from "child_process";

export interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
}

export class McpClient {
  private process: ChildProcessWithoutNullStreams | null = null;
  private requestId = 0;
  private pendingRequests = new Map<
    number,
    {
      resolve: (res: any) => void;
      reject: (err: any) => void;
      timer: NodeJS.Timeout;
    }
  >();
  private mockMode = false;

  constructor(
    private readonly command: string,
    private readonly args: string[] = [],
    private readonly timeoutMs: number = 15000
  ) {
    // Enable simulation if command environment parameters are missing
    if (!command || command.trim() === "") {
      this.mockMode = true;
    }
  }

  /**
   * Spawns the MCP server child process and sets up stream handlers.
   */
  public async connect(): Promise<void> {
    if (this.mockMode) {
      console.warn("⚠️ MCP Client: Running in Mock Simulation mode (no MCP command provided).");
      return;
    }

    return new Promise((resolve, reject) => {
      try {
        console.log(`🔌 Spawning MCP process: ${this.command} ${this.args.join(" ")}`);
        this.process = spawn(this.command, this.args, {
          env: { ...process.env },
        });

        let buffer = "";
        this.process.stdout.on("data", (data) => {
          buffer += data.toString();
          let lineEnd = buffer.indexOf("\n");
          while (lineEnd !== -1) {
            const line = buffer.substring(0, lineEnd).trim();
            buffer = buffer.substring(lineEnd + 1);
            if (line) {
              this.handleIncomingMessage(line);
            }
            lineEnd = buffer.indexOf("\n");
          }
        });

        this.process.stderr.on("data", (data) => {
          console.error(`[MCP Server stderr]: ${data.toString().trim()}`);
        });

        this.process.on("error", (err) => {
          console.error("❌ MCP Server child process error:", err);
          this.mockMode = true;
          console.warn("⚠️ MCP Client falling back to Mock Simulation mode due to spawn error.");
          resolve(); // Resolve to allow application to keep running in fallback
        });

        this.process.on("exit", (code) => {
          console.warn(`🔌 MCP Server child process exited with code: ${code}`);
          this.cleanupPendingRequests(new Error(`MCP server subprocess exited with code ${code}`));
        });

        // Small timeout to allow server to boot up
        setTimeout(() => resolve(), 800);
      } catch (err) {
        console.error("❌ Failed to instantiate MCP process connection:", err);
        this.mockMode = true;
        resolve(); // Resolve to fallback
      }
    });
  }

  /**
   * Executes a tool via JSON-RPC. Includes automatic retry on timeout.
   */
  public async callTool(toolName: string, args: Record<string, any>, retries = 2): Promise<any> {
    if (this.mockMode) {
      return this.simulateToolExecution(toolName, args);
    }

    try {
      return await this.executeRpcCall(toolName, args);
    } catch (error: any) {
      if (error.message.includes("timed out") && retries > 0) {
        console.warn(`⚠️ MCP call tool "${toolName}" timed out. Retrying... (${retries} left)`);
        return this.callTool(toolName, args, retries - 1);
      }
      throw error;
    }
  }

  private executeRpcCall(toolName: string, args: Record<string, any>): Promise<any> {
    if (!this.process) {
      throw new Error("MCP client not connected");
    }

    const id = ++this.requestId;
    const request = {
      jsonrpc: "2.0",
      method: "tools/call",
      params: {
        name: toolName,
        arguments: args,
      },
      id,
    };

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(
          new Error(`MCP tool "${toolName}" request (ID ${id}) timed out after ${this.timeoutMs}ms`)
        );
      }, this.timeoutMs);

      this.pendingRequests.set(id, { resolve, reject, timer });

      console.log(`📤 Sending MCP Request (ID ${id}): callTool "${toolName}"`);
      this.process!.stdin.write(JSON.stringify(request) + "\n");
    });
  }

  private handleIncomingMessage(line: string) {
    try {
      const msg = JSON.parse(line);
      if (msg.id !== undefined && this.pendingRequests.has(msg.id)) {
        const { resolve, reject, timer } = this.pendingRequests.get(msg.id)!;
        clearTimeout(timer);
        this.pendingRequests.delete(msg.id);

        console.log(`📥 Received MCP Response (ID ${msg.id})`);

        if (msg.error) {
          reject(new Error(msg.error.message || "MCP JSON-RPC Error"));
        } else {
          resolve(msg.result);
        }
      }
    } catch (err) {
      console.error("❌ Failed to parse incoming MCP payload line:", err);
    }
  }

  private simulateToolExecution(toolName: string, args: Record<string, any>): Promise<any> {
    return new Promise((resolve) => {
      console.log(`🧪 [Mock MCP Simulation] Calling tool "${toolName}" with args:`, args);
      setTimeout(() => {
        if (toolName.includes("create")) {
          resolve({
            isError: false,
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  workItemId: `AZ-BOARD-${Math.floor(Math.random() * 9000) + 1000}`,
                  status: "Created",
                }),
              },
            ],
          });
        } else {
          resolve({
            tools: [
              { name: "create_azure_work_item", description: "Create Azure Board Work Item" },
            ],
          });
        }
      }, 500);
    });
  }

  private cleanupPendingRequests(error: Error) {
    for (const [_, req] of this.pendingRequests.entries()) {
      clearTimeout(req.timer);
      req.reject(error);
    }
    this.pendingRequests.clear();
  }

  public disconnect() {
    if (this.process) {
      this.process.kill();
      this.process = null;
    }
  }
}
