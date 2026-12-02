-- CreateTable
CREATE TABLE "customer_accounts" (
    "id" SERIAL NOT NULL,
    "public_id" TEXT NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "email_normalized" VARCHAR(160) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "phone" VARCHAR(32),
    "status" "record_status" NOT NULL DEFAULT 'ACTIVE',
    "email_verified_at" TIMESTAMP(3),
    "token_version" INTEGER NOT NULL DEFAULT 0,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "customer_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_addresses" (
    "id" SERIAL NOT NULL,
    "public_id" TEXT NOT NULL,
    "customer_account_id" INTEGER NOT NULL,
    "label" VARCHAR(60),
    "recipient" VARCHAR(120) NOT NULL,
    "phone" VARCHAR(32) NOT NULL,
    "address_line1" VARCHAR(240) NOT NULL,
    "address_line2" VARCHAR(240),
    "city" VARCHAR(80) NOT NULL,
    "state" VARCHAR(80) NOT NULL,
    "postal_code" VARCHAR(20) NOT NULL,
    "country" VARCHAR(80) NOT NULL DEFAULT 'India',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_email_verification_tokens" (
    "id" SERIAL NOT NULL,
    "customer_account_id" INTEGER NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_email_verification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_password_reset_tokens" (
    "id" SERIAL NOT NULL,
    "customer_account_id" INTEGER NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "requested_ip" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "customer_accounts_public_id_key" ON "customer_accounts"("public_id");

-- CreateIndex
CREATE UNIQUE INDEX "customer_accounts_email_normalized_key" ON "customer_accounts"("email_normalized");

-- CreateIndex
CREATE INDEX "customer_accounts_status_idx" ON "customer_accounts"("status");

-- CreateIndex
CREATE INDEX "customer_accounts_deleted_at_idx" ON "customer_accounts"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "customer_addresses_public_id_key" ON "customer_addresses"("public_id");

-- CreateIndex
CREATE INDEX "customer_addresses_customer_account_id_idx" ON "customer_addresses"("customer_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "customer_email_verification_tokens_token_hash_key" ON "customer_email_verification_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "customer_email_verification_tokens_customer_account_id_idx" ON "customer_email_verification_tokens"("customer_account_id");

-- CreateIndex
CREATE INDEX "customer_email_verification_tokens_expires_at_idx" ON "customer_email_verification_tokens"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "customer_password_reset_tokens_token_hash_key" ON "customer_password_reset_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "customer_password_reset_tokens_customer_account_id_idx" ON "customer_password_reset_tokens"("customer_account_id");

-- CreateIndex
CREATE INDEX "customer_password_reset_tokens_expires_at_idx" ON "customer_password_reset_tokens"("expires_at");

-- AddForeignKey
ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_customer_account_id_fkey" FOREIGN KEY ("customer_account_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_email_verification_tokens" ADD CONSTRAINT "customer_email_verification_tokens_customer_account_id_fkey" FOREIGN KEY ("customer_account_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_password_reset_tokens" ADD CONSTRAINT "customer_password_reset_tokens_customer_account_id_fkey" FOREIGN KEY ("customer_account_id") REFERENCES "customer_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
