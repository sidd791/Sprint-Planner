import { NextResponse } from "next/server";
import { CreateRoomUseCase } from "@/modules/room/application/use-cases/CreateRoomUseCase";
import { PrismaRoomRepository } from "@/modules/room/infrastructure/repositories/PrismaRoomRepository";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: "Room title is required" }, { status: 400 });
    }

    // Instantiate repository and use case following clean architecture DI patterns
    const roomRepository = new PrismaRoomRepository();
    const createRoomUseCase = new CreateRoomUseCase(roomRepository);

    const result = await createRoomUseCase.execute({ title });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    console.error("❌ Error creating room:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
