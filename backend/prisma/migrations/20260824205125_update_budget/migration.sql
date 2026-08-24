/*
  Warnings:

  - You are about to drop the column `budgetMax` on the `Trip` table. All the data in the column will be lost.
  - You are about to drop the column `budgetMin` on the `Trip` table. All the data in the column will be lost.
  - Added the required column `budgetTier` to the `Trip` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Trip" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "budgetTier" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "travelers" INTEGER NOT NULL DEFAULT 1,
    "interests" TEXT NOT NULL,
    "itinerary" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Planned',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Trip_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Trip" ("createdAt", "currency", "destination", "durationDays", "id", "interests", "itinerary", "status", "travelers", "updatedAt", "userId") SELECT "createdAt", "currency", "destination", "durationDays", "id", "interests", "itinerary", "status", "travelers", "updatedAt", "userId" FROM "Trip";
DROP TABLE "Trip";
ALTER TABLE "new_Trip" RENAME TO "Trip";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
