-- CreateTable
CREATE TABLE "creator_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "bio" TEXT,
    "bannerUrl" TEXT,
    "bankName" TEXT,
    "bankAccountNo" TEXT,
    "bankAccountName" TEXT,
    "platformFeePercent" INTEGER NOT NULL DEFAULT 20,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "followersCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_followers" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_followers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_listings" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "productId" TEXT,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT,
    "categoryName" TEXT NOT NULL DEFAULT 'Học liệu số',
    "fileUrl" TEXT,
    "previewUrl" TEXT,
    "priceVnd" INTEGER NOT NULL DEFAULT 0,
    "ownershipConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "licenseTerms" TEXT NOT NULL DEFAULT 'Sử dụng cá nhân & giảng dạy trên lớp',
    "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "moderatorNote" TEXT,
    "moderatedById" TEXT,
    "moderatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_commissions" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "listingId" TEXT,
    "orderId" TEXT,
    "orderItemId" TEXT,
    "grossVnd" INTEGER NOT NULL,
    "platformFeePercent" INTEGER NOT NULL,
    "platformFeeVnd" INTEGER NOT NULL,
    "creatorNetVnd" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'EARNED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_payouts" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "amountVnd" INTEGER NOT NULL,
    "bankSnapshotJson" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "adminNote" TEXT,
    "processedById" TEXT,
    "processedAt" TIMESTAMP(3),
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "community_topics" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Phương pháp dạy học',
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "likesCount" INTEGER NOT NULL DEFAULT 0,
    "repliesCount" INTEGER NOT NULL DEFAULT 0,
    "viewsCount" INTEGER NOT NULL DEFAULT 0,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "isSolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "community_topics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "community_replies" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "isAccepted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "community_topic_likes" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_topic_likes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_profiles_userId_key" ON "creator_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_profiles_slug_key" ON "creator_profiles"("slug");

-- CreateIndex
CREATE INDEX "creator_followers_userId_idx" ON "creator_followers"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_followers_creatorId_userId_key" ON "creator_followers"("creatorId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_listings_productId_key" ON "creator_listings"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_listings_slug_key" ON "creator_listings"("slug");

-- CreateIndex
CREATE INDEX "creator_listings_creatorId_status_idx" ON "creator_listings"("creatorId", "status");

-- CreateIndex
CREATE INDEX "creator_listings_status_createdAt_idx" ON "creator_listings"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "creator_commissions_orderItemId_key" ON "creator_commissions"("orderItemId");

-- CreateIndex
CREATE INDEX "creator_commissions_creatorId_status_idx" ON "creator_commissions"("creatorId", "status");

-- CreateIndex
CREATE INDEX "creator_payouts_creatorId_status_idx" ON "creator_payouts"("creatorId", "status");

-- CreateIndex
CREATE INDEX "creator_payouts_status_requestedAt_idx" ON "creator_payouts"("status", "requestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "community_topics_slug_key" ON "community_topics"("slug");

-- CreateIndex
CREATE INDEX "community_topics_category_createdAt_idx" ON "community_topics"("category", "createdAt");

-- CreateIndex
CREATE INDEX "community_topics_isPinned_createdAt_idx" ON "community_topics"("isPinned", "createdAt");

-- CreateIndex
CREATE INDEX "community_replies_topicId_createdAt_idx" ON "community_replies"("topicId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "community_topic_likes_topicId_userId_key" ON "community_topic_likes"("topicId", "userId");

-- AddForeignKey
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_followers" ADD CONSTRAINT "creator_followers_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_followers" ADD CONSTRAINT "creator_followers_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_listings" ADD CONSTRAINT "creator_listings_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_listings" ADD CONSTRAINT "creator_listings_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_listings" ADD CONSTRAINT "creator_listings_moderatedById_fkey" FOREIGN KEY ("moderatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_commissions" ADD CONSTRAINT "creator_commissions_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_commissions" ADD CONSTRAINT "creator_commissions_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "creator_listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_payouts" ADD CONSTRAINT "creator_payouts_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_payouts" ADD CONSTRAINT "creator_payouts_processedById_fkey" FOREIGN KEY ("processedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_topics" ADD CONSTRAINT "community_topics_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_replies" ADD CONSTRAINT "community_replies_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "community_topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_replies" ADD CONSTRAINT "community_replies_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_topic_likes" ADD CONSTRAINT "community_topic_likes_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "community_topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_topic_likes" ADD CONSTRAINT "community_topic_likes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
