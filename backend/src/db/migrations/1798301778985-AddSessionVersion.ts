import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSessionVersion1798301778985 implements MigrationInterface {
    name = 'AddSessionVersion1798301778985'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD "sessionVersion" integer NOT NULL DEFAULT '1'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users" DROP COLUMN "sessionVersion"
        `);
    }

}
