import { MigrationInterface, QueryRunner } from "typeorm";

export class EmailVerificationTokens1798424460461 implements MigrationInterface {
    name = 'EmailVerificationTokens1798424460461'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "email_verification_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "token_hash" character(64) NOT NULL, "email" character varying(255) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_417a095bbed21c2369a6a01ab9a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_email_verification_user" ON "email_verification_tokens" ("user_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_email_verification_hash" ON "email_verification_tokens" ("token_hash") `);
        await queryRunner.query(`ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "FK_fdcb77f72f529bf65c95d72a147" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_verification_tokens" DROP CONSTRAINT "FK_fdcb77f72f529bf65c95d72a147"`);
        await queryRunner.query(`DROP INDEX "public"."uq_email_verification_hash"`);
        await queryRunner.query(`DROP INDEX "public"."idx_email_verification_user"`);
        await queryRunner.query(`DROP TABLE "email_verification_tokens"`);
    }

}
