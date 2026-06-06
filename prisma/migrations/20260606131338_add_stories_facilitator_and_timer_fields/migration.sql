-- CreateEnum
CREATE TYPE "StoryStatus" AS ENUM ('PENDING', 'ESTIMATING', 'ESTIMATED');

-- AlterTable
ALTER TABLE "rooms" ADD COLUMN     "facilitator_id" TEXT;

-- AlterTable
ALTER TABLE "voting_rounds" ADD COLUMN     "story_id" TEXT;

-- CreateTable
CREATE TABLE "stories" (
    "id" TEXT NOT NULL,
    "room_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "StoryStatus" NOT NULL DEFAULT 'PENDING',
    "estimate" INTEGER,
    "azure_work_item_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stories_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "voting_rounds" ADD CONSTRAINT "voting_rounds_story_id_fkey" FOREIGN KEY ("story_id") REFERENCES "stories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
