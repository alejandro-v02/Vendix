import { MigrationInterface, QueryRunner } from "typeorm";

export class Categories1798561432024 implements MigrationInterface {
    name = 'Categories1798561432024'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "business_id" uuid NOT NULL, "name" character varying(80) NOT NULL, CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_categories_business_name" ON "categories" ("business_id", "name") WHERE "deleted_at" IS NULL`);
        await queryRunner.query(`ALTER TABLE "categories" ADD CONSTRAINT "FK_91da72e2f6ec2a1c45a8f4aaf30" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "categories" DROP CONSTRAINT "FK_91da72e2f6ec2a1c45a8f4aaf30"`);
        await queryRunner.query(`DROP INDEX "public"."uq_categories_business_name"`);
        await queryRunner.query(`DROP TABLE "categories"`);
    }

}
