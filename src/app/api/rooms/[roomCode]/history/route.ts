import { NextResponse } from "next/server";
import { GetRoundHistoryUseCase } from "@/modules/voting/application/use-cases/GetRoundHistoryUseCase";
import { PrismaRoomRepository } from "@/modules/room/infrastructure/repositories/PrismaRoomRepository";
import { PrismaVotingRoundRepository } from "@/modules/voting/infrastructure/repositories/PrismaVotingRoundRepository";
import { PrismaVoteRepository } from "@/modules/voting/infrastructure/repositories/PrismaVoteRepository";

export async function GET(request: Request, { params }: { params: Promise<{ roomCode: string }> }) {
  try {
    const unwrappedParams = await params;
    const { roomCode } = unwrappedParams;

    if (!roomCode || roomCode.trim().length !== 6) {
      return NextResponse.json({ error: "Invalid room code" }, { status: 400 });
    }

    const roomRepository = new PrismaRoomRepository();
    const roundRepository = new PrismaVotingRoundRepository();
    const voteRepository = new PrismaVoteRepository();

    const getRoundHistoryUseCase = new GetRoundHistoryUseCase(
      roomRepository,
      roundRepository,
      voteRepository
    );

    const history = await getRoundHistoryUseCase.execute(roomCode);

    return NextResponse.json(history, { status: 200 });
  } catch (error: any) {
    console.error("❌ Error fetching room history:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
