import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "personal_information" ADD COLUMN "personal_number" varchar;
  ALTER TABLE "manager_info" ADD COLUMN "personal_number" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "personal_information" DROP COLUMN "personal_number";
  ALTER TABLE "manager_info" DROP COLUMN "personal_number";`)
}
