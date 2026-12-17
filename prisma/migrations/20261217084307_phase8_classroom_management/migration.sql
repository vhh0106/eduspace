-- CreateTable
CREATE TABLE "classroom_members" (
    "id" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "userId" TEXT,
    "role" TEXT NOT NULL DEFAULT 'STUDENT',
    "studentName" TEXT NOT NULL,
    "studentCode" TEXT,
    "groupName" TEXT,
    "rewardPoints" INTEGER NOT NULL DEFAULT 0,
    "starsCount" INTEGER NOT NULL DEFAULT 0,
    "teacherNote" TEXT,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "classroom_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_records" (
    "id" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "dateKey" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PRESENT',
    "note" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "classroom_assignments" (
    "id" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dueDate" TIMESTAMP(3),
    "maxScore" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "coefficient" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "classroom_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_submissions" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "content" TEXT,
    "score" DOUBLE PRECISION,
    "teacherFeedback" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "submittedAt" TIMESTAMP(3),
    "gradedAt" TIMESTAMP(3),

    CONSTRAINT "assignment_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_reward_logs" (
    "id" TEXT NOT NULL,
    "classroomId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 5,
    "badgeTitle" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_reward_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "classroom_members_classroomId_idx" ON "classroom_members"("classroomId");

-- CreateIndex
CREATE INDEX "classroom_members_userId_idx" ON "classroom_members"("userId");

-- CreateIndex
CREATE INDEX "attendance_records_classroomId_dateKey_idx" ON "attendance_records"("classroomId", "dateKey");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_records_classroomId_memberId_dateKey_key" ON "attendance_records"("classroomId", "memberId", "dateKey");

-- CreateIndex
CREATE INDEX "classroom_assignments_classroomId_createdAt_idx" ON "classroom_assignments"("classroomId", "createdAt");

-- CreateIndex
CREATE INDEX "assignment_submissions_memberId_idx" ON "assignment_submissions"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_submissions_assignmentId_memberId_key" ON "assignment_submissions"("assignmentId", "memberId");

-- CreateIndex
CREATE INDEX "student_reward_logs_classroomId_createdAt_idx" ON "student_reward_logs"("classroomId", "createdAt");

-- CreateIndex
CREATE INDEX "student_reward_logs_memberId_idx" ON "student_reward_logs"("memberId");

-- AddForeignKey
ALTER TABLE "classroom_members" ADD CONSTRAINT "classroom_members_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classroom_members" ADD CONSTRAINT "classroom_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "classroom_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classroom_assignments" ADD CONSTRAINT "classroom_assignments_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_submissions" ADD CONSTRAINT "assignment_submissions_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "classroom_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_submissions" ADD CONSTRAINT "assignment_submissions_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "classroom_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_reward_logs" ADD CONSTRAINT "student_reward_logs_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_reward_logs" ADD CONSTRAINT "student_reward_logs_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "classroom_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
