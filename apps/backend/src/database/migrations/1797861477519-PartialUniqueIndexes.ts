import { MigrationInterface, QueryRunner } from 'typeorm';

/** La unicidad de email y slug ignora las filas borradas lógicamente. */
export class PartialUniqueIndexes1797861477519 implements MigrationInterface {
  name = 'PartialUniqueIndexes1797861477519';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."uq_users_email"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_users_email" ON "users" ("email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(`DROP INDEX "public"."uq_businesses_slug"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_businesses_slug" ON "businesses" ("slug") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."uq_users_email"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_users_email" ON "users" ("email")`,
    );
    await queryRunner.query(`DROP INDEX "public"."uq_businesses_slug"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_businesses_slug" ON "businesses" ("slug")`,
    );
  }
}
