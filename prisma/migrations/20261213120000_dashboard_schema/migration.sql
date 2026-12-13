-- CreateEnum
CREATE TYPE "KycStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('SPLIT_COMPLETED', 'SPLIT_PARTIAL', 'TRANSFER_FAILED', 'DEPOSIT_RECEIVED', 'KYC_VERIFIED', 'KYC_REJECTED', 'ACCOUNT_OPENED');

-- AlterEnum
ALTER TYPE "IncomeSource" ADD VALUE 'HEPAID';

-- AlterEnum
ALTER TYPE "LedgerKind" ADD VALUE 'WALLET_MOVE';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "country" TEXT NOT NULL DEFAULT 'NG',
ADD COLUMN     "kycFailureReason" TEXT,
ADD COLUMN     "kycIdLast4" TEXT,
ADD COLUMN     "kycIdType" TEXT,
ADD COLUMN     "kycStatus" "KycStatus" NOT NULL DEFAULT 'NOT_STARTED',
ADD COLUMN     "kycVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "notifyEmail" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifyInApp" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "paydayDom" INTEGER,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "salaryAmountKobo" INTEGER,
ADD COLUMN     "salaryEmployer" TEXT,
ADD COLUMN     "virtualAccountBank" TEXT,
ADD COLUMN     "virtualAccountName" TEXT,
ADD COLUMN     "virtualAccountNumber" TEXT,
ADD COLUMN     "virtualAccountRef" TEXT;

-- AlterTable
ALTER TABLE "Recipient" RENAME COLUMN "paystackRecipientCode" TO "providerRecipientCode";

-- AlterTable
ALTER TABLE "SplitRuleItem" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "priority" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "walletId" TEXT;

-- AlterTable
ALTER TABLE "Transfer" RENAME COLUMN "paystackTransferCode" TO "providerTransferCode";
ALTER TABLE "Transfer" ADD COLUMN "providerRef" TEXT;

-- AlterTable
ALTER TABLE "LedgerEntry" ADD COLUMN "category" TEXT,
ADD COLUMN "counterparty" TEXT,
ADD COLUMN "reference" TEXT,
ADD COLUMN "walletId" TEXT;

-- Preserve existing ledger rows while assigning each one a stable reference.
UPDATE "LedgerEntry" SET "reference" = 'legacy-' || "id" WHERE "reference" IS NULL;
ALTER TABLE "LedgerEntry" ALTER COLUMN "reference" SET NOT NULL;

-- CreateTable
CREATE TABLE "Wallet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'General',
    "goalKobo" INTEGER,
    "balanceKobo" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Wallet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "href" TEXT,
    "dedupeKey" TEXT,
    "readAt" TIMESTAMP(3),
    "emailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Wallet_userId_idx" ON "Wallet"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Wallet_userId_name_key" ON "Wallet"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_dedupeKey_key" ON "Notification"("dedupeKey");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId", "readAt", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_virtualAccountRef_key" ON "User"("virtualAccountRef");

-- CreateIndex
CREATE UNIQUE INDEX "Transfer_providerRef_key" ON "Transfer"("providerRef");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerEntry_reference_key" ON "LedgerEntry"("reference");

-- CreateIndex
CREATE INDEX "LedgerEntry_walletId_createdAt_idx" ON "LedgerEntry"("walletId", "createdAt");

-- AddForeignKey
ALTER TABLE "Wallet" ADD CONSTRAINT "Wallet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SplitRuleItem" ADD CONSTRAINT "SplitRuleItem_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
