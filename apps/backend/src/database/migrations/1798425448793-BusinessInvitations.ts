import { MigrationInterface, QueryRunner } from "typeorm";

export class BusinessInvitations1798425448793 implements MigrationInterface {
    name = 'BusinessInvitations1798425448793'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "business_invitations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "business_id" uuid NOT NULL, "email" character varying(255) NOT NULL, "role" "public"."business_memberships_role_enum" NOT NULL, "token_hash" character(64) NOT NULL, "invited_by" uuid NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "accepted_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6961c1a5c94f4c01e2eb6e4b299" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_invitation_business" ON "business_invitations" ("business_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_invitation_hash" ON "business_invitations" ("token_hash") `);
        await queryRunner.query(`ALTER TABLE "business_invitations" ADD CONSTRAINT "FK_be825ea9419529b47aa6cbbaee2" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "business_invitations" ADD CONSTRAINT "FK_4ad5d3e50403ee6def3d7d1703f" FOREIGN KEY ("invited_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "business_invitations" DROP CONSTRAINT "FK_4ad5d3e50403ee6def3d7d1703f"`);
        await queryRunner.query(`ALTER TABLE "business_invitations" DROP CONSTRAINT "FK_be825ea9419529b47aa6cbbaee2"`);
        await queryRunner.query(`DROP INDEX "public"."uq_invitation_hash"`);
        await queryRunner.query(`DROP INDEX "public"."idx_invitation_business"`);
        await queryRunner.query(`DROP TABLE "business_invitations"`);
    }

}
