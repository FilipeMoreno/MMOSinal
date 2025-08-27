-- AlterTable
ALTER TABLE "public"."cloud_backups" ADD COLUMN     "appVersion" TEXT,
ADD COLUMN     "compressionRatio" DOUBLE PRECISION,
ADD COLUMN     "deviceId" TEXT,
ADD COLUMN     "originalFileSize" BIGINT,
ADD COLUMN     "uploadCompletedAt" TIMESTAMP(3);
