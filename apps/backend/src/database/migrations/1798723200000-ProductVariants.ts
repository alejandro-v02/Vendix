import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProductVariants1798723200000 implements MigrationInterface {
  name = 'ProductVariants1798723200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "product_variants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "business_id" uuid NOT NULL, "product_id" uuid NOT NULL, "name" character varying(100) NOT NULL, "sku" character varying(60), "barcode" character varying(64), "price" numeric(14,2), "cost" numeric(14,2), "min_stock" integer NOT NULL DEFAULT 0, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "pk_product_variants" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_product_variants_business_product" ON "product_variants" ("business_id", "product_id")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_product_variants_business_sku" ON "product_variants" ("business_id", "sku") WHERE "deleted_at" IS NULL AND "sku" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_product_variants_business_barcode" ON "product_variants" ("business_id", "barcode") WHERE "deleted_at" IS NULL AND "barcode" IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_variants" ADD CONSTRAINT "fk_product_variants_business" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_variants" ADD CONSTRAINT "fk_product_variants_product" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "product_variants" DROP CONSTRAINT "fk_product_variants_product"`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_variants" DROP CONSTRAINT "fk_product_variants_business"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_product_variants_business_barcode"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_product_variants_business_sku"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_product_variants_business_product"`,
    );
    await queryRunner.query(`DROP TABLE "product_variants"`);
  }
}
