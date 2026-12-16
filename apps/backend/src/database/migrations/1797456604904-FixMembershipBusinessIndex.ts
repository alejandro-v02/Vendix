import { MigrationInterface, QueryRunner } from "typeorm";

export class FixMembershipBusinessIndex1797456604904 implements MigrationInterface {
    name = 'FixMembershipBusinessIndex1797456604904'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_membership_business"`);
        await queryRunner.query(`CREATE INDEX "idx_membership_business" ON "business_memberships" ("business_id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_membership_business"`);
        await queryRunner.query(`CREATE INDEX "idx_membership_business" ON "business_memberships" ("role") `);
    }

}
