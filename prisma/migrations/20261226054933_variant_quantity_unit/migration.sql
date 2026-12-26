-- CreateEnum
CREATE TYPE "VariantUnit" AS ENUM ('ML', 'L', 'G', 'KG');

-- AlterTable
ALTER TABLE "ProductVariant" ADD COLUMN     "quantity" DECIMAL(10,3),
ADD COLUMN     "unit" "VariantUnit";
