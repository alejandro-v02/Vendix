import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1797387696817 implements MigrationInterface {
  name = 'InitialSchema1797387696817';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "email" character varying(255) NOT NULL, "password_hash" character varying(255) NOT NULL, "full_name" character varying(120) NOT NULL, "email_verified" boolean NOT NULL DEFAULT false, "is_platform_admin" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_users_email" ON "users" ("email") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."business_memberships_role_enum" AS ENUM('OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE')`,
    );
    await queryRunner.query(
      `CREATE TABLE "business_memberships" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "business_id" uuid NOT NULL, "role" "public"."business_memberships_role_enum" NOT NULL DEFAULT 'EMPLOYEE', CONSTRAINT "PK_175d328b8efceccea96a421d8f5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_membership_business" ON "business_memberships" ("role") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_membership_user_business" ON "business_memberships" ("user_id", "business_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "businesses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "name" character varying(150) NOT NULL, "slug" character varying(80) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'COP', "timezone" character varying(60) NOT NULL DEFAULT 'America/Bogota', "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_bc1bf63498dd2368ce3dc8686e8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_businesses_slug" ON "businesses" ("slug") `,
    );
    await queryRunner.query(
      `ALTER TABLE "business_memberships" ADD CONSTRAINT "FK_084ba14a564f50700a6bba294c4" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "business_memberships" ADD CONSTRAINT "FK_4e40cad67e52269e5d14db61a74" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "business_memberships" DROP CONSTRAINT "FK_4e40cad67e52269e5d14db61a74"`,
    );
    await queryRunner.query(
      `ALTER TABLE "business_memberships" DROP CONSTRAINT "FK_084ba14a564f50700a6bba294c4"`,
    );
    await queryRunner.query(`DROP INDEX "public"."uq_businesses_slug"`);
    await queryRunner.query(`DROP TABLE "businesses"`);
    await queryRunner.query(
      `DROP INDEX "public"."uq_membership_user_business"`,
    );
    await queryRunner.query(`DROP INDEX "public"."idx_membership_business"`);
    await queryRunner.query(`DROP TABLE "business_memberships"`);
    await queryRunner.query(
      `DROP TYPE "public"."business_memberships_role_enum"`,
    );
    await queryRunner.query(`DROP INDEX "public"."uq_users_email"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
