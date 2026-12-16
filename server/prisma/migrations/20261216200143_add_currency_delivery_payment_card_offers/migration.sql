-- CreateEnum
CREATE TYPE "CardType" AS ENUM ('CREDIT', 'DEBIT', 'BOTH');

-- CreateEnum
CREATE TYPE "DeliveryZone" AS ENUM ('KANDY_FREE', 'OTHER_AREAS', 'STORE_PICKUP');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('COD', 'CREDIT_CARD', 'DEBIT_CARD', 'KOKO');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "card_offer_discount_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "card_offer_id" TEXT,
ADD COLUMN     "card_offer_title" TEXT,
ADD COLUMN     "delivery_fee_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "delivery_zone" "DeliveryZone" NOT NULL DEFAULT 'OTHER_AREAS',
ADD COLUMN     "payment_fee_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "payment_method" "PaymentMethod" NOT NULL DEFAULT 'CREDIT_CARD';

-- AlterTable
ALTER TABLE "store_settings" ADD COLUMN     "cod_fee_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "credit_card_fee_percent" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "debit_card_fee_percent" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "free_delivery_areas" TEXT NOT NULL DEFAULT 'Kandy, Peradeniya, Katugastota, Kundasale, Digana',
ADD COLUMN     "kandy_delivery_fee_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "koko_fee_percent" DOUBLE PRECISION NOT NULL DEFAULT 10,
ADD COLUMN     "other_area_delivery_fee_cents" INTEGER NOT NULL DEFAULT 40000,
ADD COLUMN     "usd_exchange_rate" DOUBLE PRECISION NOT NULL DEFAULT 300,
ALTER COLUMN "address" SET DEFAULT 'No. 42 Peradeniya Road, Kandy, Sri Lanka',
ALTER COLUMN "phone" SET DEFAULT '+94 81 234 5678 / +94 77 123 4567';

-- CreateTable
CREATE TABLE "card_offers" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "card_type" "CardType" NOT NULL DEFAULT 'CREDIT',
    "discount_type" "DiscountType" NOT NULL,
    "discount_value" INTEGER NOT NULL,
    "min_order_cents" INTEGER NOT NULL DEFAULT 0,
    "max_discount_cents" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "show_on_banner" BOOLEAN NOT NULL DEFAULT true,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "card_offers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "card_offers_is_active_card_type_expires_at_idx" ON "card_offers"("is_active", "card_type", "expires_at");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_card_offer_id_fkey" FOREIGN KEY ("card_offer_id") REFERENCES "card_offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
