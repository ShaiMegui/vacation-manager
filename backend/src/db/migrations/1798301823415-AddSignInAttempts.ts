import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSignInAttempts1798301823415 implements MigrationInterface {
    name = 'AddSignInAttempts1798301823415'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "sign_in_attempts" (
                "email" character varying NOT NULL,
                "count" integer NOT NULL,
                "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
                CONSTRAINT "PK_5f29a7dfbc557581c5eab89e10f" PRIMARY KEY ("email")
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE "sign_in_attempts"
        `);
    }

}
