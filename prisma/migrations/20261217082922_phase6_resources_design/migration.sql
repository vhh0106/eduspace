-- AlterTable
ALTER TABLE "resources" ADD COLUMN     "curriculum" TEXT NOT NULL DEFAULT 'GDPT 2018',
ADD COLUMN     "fileUrl" TEXT,
ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'vi',
ADD COLUMN     "licenseType" TEXT NOT NULL DEFAULT 'FREE_CC',
ADD COLUMN     "textbookSeries" TEXT NOT NULL DEFAULT 'Kết nối tri thức';

-- CreateTable
CREATE TABLE "resource_favorites" (
    "userId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_favorites_pkey" PRIMARY KEY ("userId","resourceId")
);

-- CreateTable
CREATE TABLE "resource_collections" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resource_collection_items" (
    "collectionId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_collection_items_pkey" PRIMARY KEY ("collectionId","resourceId")
);

-- CreateTable
CREATE TABLE "design_projects" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "productKind" TEXT NOT NULL DEFAULT 'Giấy khen',
    "pageSize" TEXT NOT NULL DEFAULT 'A4',
    "widthPx" INTEGER NOT NULL DEFAULT 794,
    "heightPx" INTEGER NOT NULL DEFAULT 562,
    "background" TEXT NOT NULL DEFAULT '#FFFFFF',
    "elementsJson" JSONB NOT NULL,
    "isTemplate" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "design_projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "resource_collections_userId_idx" ON "resource_collections"("userId");

-- CreateIndex
CREATE INDEX "design_projects_authorId_updatedAt_idx" ON "design_projects"("authorId", "updatedAt");

-- AddForeignKey
ALTER TABLE "resource_favorites" ADD CONSTRAINT "resource_favorites_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_favorites" ADD CONSTRAINT "resource_favorites_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_collections" ADD CONSTRAINT "resource_collections_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_collection_items" ADD CONSTRAINT "resource_collection_items_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "resource_collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resource_collection_items" ADD CONSTRAINT "resource_collection_items_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "design_projects" ADD CONSTRAINT "design_projects_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
