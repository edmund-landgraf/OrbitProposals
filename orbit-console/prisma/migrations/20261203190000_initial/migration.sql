CREATE TABLE "ConsoleAuditEvent" (
  "id" UUID NOT NULL,
  "actorEmail" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "targetType" TEXT,
  "targetId" TEXT,
  "requestId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "details" JSONB NOT NULL DEFAULT '{}',
  CONSTRAINT "ConsoleAuditEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ConsoleAuditEvent_createdAt_idx" ON "ConsoleAuditEvent"("createdAt");
CREATE INDEX "ConsoleAuditEvent_actorEmail_createdAt_idx" ON "ConsoleAuditEvent"("actorEmail", "createdAt");
CREATE INDEX "ConsoleAuditEvent_targetType_targetId_idx" ON "ConsoleAuditEvent"("targetType", "targetId");
