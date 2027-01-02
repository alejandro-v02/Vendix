import { MigrationInterface, QueryRunner } from "typeorm";

export class InventoryMovements1798848018243 implements MigrationInterface {
    name = 'InventoryMovements1798848018243'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."inventory_movements_type_enum" AS ENUM('INITIAL', 'PURCHASE', 'SALE', 'RETURN', 'ADJUSTMENT')`);
        await queryRunner.query(`CREATE TABLE "inventory_movements" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "business_id" uuid NOT NULL, "variant_id" uuid NOT NULL, "type" "public"."inventory_movements_type_enum" NOT NULL, "quantity" integer NOT NULL, "unit_cost" numeric(14,2), "reason" character varying(200), "created_by" uuid NOT NULL, CONSTRAINT "ck_inventory_movements_adjustment_reason" CHECK ("type" <> 'ADJUSTMENT' OR ("reason" IS NOT NULL AND length(btrim("reason")) > 0)), CONSTRAINT "ck_inventory_movements_quantity_sign" CHECK (("type" IN ('INITIAL', 'PURCHASE', 'RETURN') AND "quantity" > 0)
   OR ("type" = 'SALE' AND "quantity" < 0)
   OR "type" = 'ADJUSTMENT'), CONSTRAINT "ck_inventory_movements_quantity_nonzero" CHECK ("quantity" <> 0), CONSTRAINT "PK_d7597827c1dcffae889db3ab873" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_inventory_movements_business_variant_created" ON "inventory_movements" ("business_id", "variant_id", "created_at") `);
        await queryRunner.query(`ALTER TABLE "inventory_movements" ADD CONSTRAINT "fk_inventory_movements_business" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" ADD CONSTRAINT "fk_inventory_movements_variant" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" ADD CONSTRAINT "fk_inventory_movements_created_by" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "inventory_movements" DROP CONSTRAINT "fk_inventory_movements_created_by"`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" DROP CONSTRAINT "fk_inventory_movements_variant"`);
        await queryRunner.query(`ALTER TABLE "inventory_movements" DROP CONSTRAINT "fk_inventory_movements_business"`);
        await queryRunner.query(`DROP INDEX "public"."idx_inventory_movements_business_variant_created"`);
        await queryRunner.query(`DROP TABLE "inventory_movements"`);
        await queryRunner.query(`DROP TYPE "public"."inventory_movements_type_enum"`);
    }

}
