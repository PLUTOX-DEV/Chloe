CREATE TABLE "Player" (
  "id" TEXT NOT NULL,
  "telegramId" BIGINT NOT NULL,
  "firstName" TEXT NOT NULL,
  "username" TEXT,
  "walletAddress" TEXT,
  "bestScore" INTEGER NOT NULL DEFAULT 0,
  "totalGames" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "GameSession" (
  "id" TEXT NOT NULL,
  "playerId" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "duration" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GameSession_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Quest" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "points" INTEGER NOT NULL DEFAULT 0,
  "url" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Quest_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Announcement" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Player_telegramId_key" ON "Player"("telegramId");
CREATE INDEX "GameSession_createdAt_score_idx" ON "GameSession"("createdAt","score");
CREATE INDEX "GameSession_playerId_createdAt_idx" ON "GameSession"("playerId","createdAt");
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;
