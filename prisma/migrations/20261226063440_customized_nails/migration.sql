-- AlterTable
ALTER TABLE "CartItem" ADD COLUMN     "customizationId" TEXT;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "customImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "customNote" TEXT,
ADD COLUMN     "customizationId" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "customNailsEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "customNailsInstructions" TEXT;

-- CreateTable
CREATE TABLE "NailCustomization" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT,
    "images" TEXT[],
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NailCustomization_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NailCustomization_userId_idx" ON "NailCustomization"("userId");

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_customizationId_fkey" FOREIGN KEY ("customizationId") REFERENCES "NailCustomization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NailCustomization" ADD CONSTRAINT "NailCustomization_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NailCustomization" ADD CONSTRAINT "NailCustomization_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_customizationId_fkey" FOREIGN KEY ("customizationId") REFERENCES "NailCustomization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
