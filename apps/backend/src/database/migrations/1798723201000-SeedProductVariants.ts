import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedProductVariants1798723201000 implements MigrationInterface {
  name = 'SeedProductVariants1798723201000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "product_variants" ("id", "business_id", "product_id", "name", "sku", "barcode", "price", "cost", "min_stock", "is_active")
       SELECT md5(p."id"::text || ':product-variant-default')::uuid, p."business_id", p."id", 'Único', NULL, NULL, NULL, NULL, 0, true
       FROM "products" p
       WHERE NOT EXISTS (
         SELECT 1
         FROM "product_variants" v
         WHERE v."business_id" = p."business_id"
           AND v."product_id" = p."id"
           AND v."deleted_at" IS NULL
       )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "product_variants" v
       USING "products" p
       WHERE v."id" = md5(p."id"::text || ':product-variant-default')::uuid`,
    );
  }
}
