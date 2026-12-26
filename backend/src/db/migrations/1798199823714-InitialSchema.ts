import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1798199823714 implements MigrationInterface {
    name = 'InitialSchema1798199823714'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "holidays" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "date" date NOT NULL,
                "label" character varying NOT NULL,
                CONSTRAINT "UQ_40dfddee0c0d7125c767d8962b1" UNIQUE ("date"),
                CONSTRAINT "PK_3646bdd4c3817d954d830881dfe" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."user_role" AS ENUM('REQUESTER', 'VALIDATOR')
        `);
        await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "email" character varying NOT NULL,
                "passwordHash" character varying NOT NULL,
                "firstName" character varying NOT NULL,
                "lastName" character varying NOT NULL,
                "role" "public"."user_role" NOT NULL,
                "annualAllowance" integer NOT NULL DEFAULT '25',
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."request_status" AS ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')
        `);
        await queryRunner.query(`
            CREATE TABLE "vacation_requests" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "userId" uuid NOT NULL,
                "startDate" date NOT NULL,
                "endDate" date NOT NULL,
                "reason" text,
                "status" "public"."request_status" NOT NULL DEFAULT 'PENDING',
                "decisionComment" text,
                "decidedById" uuid,
                "decidedAt" TIMESTAMP WITH TIME ZONE,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "CHK_vacation_dates_ordered" CHECK ("endDate" >= "startDate"),
                CONSTRAINT "PK_e8ca8afb59b9a4350c339b66843" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_6602d5f136169d1e47ec4682cf" ON "vacation_requests" ("status", "startDate")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_8001298bee569ada049b7316f3" ON "vacation_requests" ("userId", "startDate")
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."notification_type" AS ENUM('REQUEST_APPROVED', 'REQUEST_REJECTED')
        `);
        await queryRunner.query(`
            CREATE TABLE "notifications" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "userId" uuid NOT NULL,
                "requestId" uuid NOT NULL,
                "type" "public"."notification_type" NOT NULL,
                "readAt" TIMESTAMP WITH TIME ZONE,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_21e65af2f4f242d4c85a92aff4" ON "notifications" ("userId", "createdAt")
        `);
        await queryRunner.query(`
            CREATE TABLE "request_status_history" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "requestId" uuid NOT NULL,
                "fromStatus" "public"."request_status",
                "toStatus" "public"."request_status" NOT NULL,
                "actorId" uuid NOT NULL,
                "comment" text,
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_3b927b710932269a39be5054997" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_aff1e69478b428d835980cc44a" ON "request_status_history" ("requestId")
        `);
        await queryRunner.query(`
            ALTER TABLE "vacation_requests"
            ADD CONSTRAINT "FK_0599c957d6d52b2315b7bda159c" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "vacation_requests"
            ADD CONSTRAINT "FK_c987a9e493aec220b743a1cfc76" FOREIGN KEY ("decidedById") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD CONSTRAINT "FK_692a909ee0fa9383e7859f9b406" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications"
            ADD CONSTRAINT "FK_7f30bf6237f6d8c74823f183960" FOREIGN KEY ("requestId") REFERENCES "vacation_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history"
            ADD CONSTRAINT "FK_aff1e69478b428d835980cc44a3" FOREIGN KEY ("requestId") REFERENCES "vacation_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history"
            ADD CONSTRAINT "FK_efc40c814a6f3444a796a6226cb" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "request_status_history" DROP CONSTRAINT "FK_efc40c814a6f3444a796a6226cb"
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history" DROP CONSTRAINT "FK_aff1e69478b428d835980cc44a3"
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications" DROP CONSTRAINT "FK_7f30bf6237f6d8c74823f183960"
        `);
        await queryRunner.query(`
            ALTER TABLE "notifications" DROP CONSTRAINT "FK_692a909ee0fa9383e7859f9b406"
        `);
        await queryRunner.query(`
            ALTER TABLE "vacation_requests" DROP CONSTRAINT "FK_c987a9e493aec220b743a1cfc76"
        `);
        await queryRunner.query(`
            ALTER TABLE "vacation_requests" DROP CONSTRAINT "FK_0599c957d6d52b2315b7bda159c"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_aff1e69478b428d835980cc44a"
        `);
        await queryRunner.query(`
            DROP TABLE "request_status_history"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_21e65af2f4f242d4c85a92aff4"
        `);
        await queryRunner.query(`
            DROP TABLE "notifications"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."notification_type"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_8001298bee569ada049b7316f3"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_6602d5f136169d1e47ec4682cf"
        `);
        await queryRunner.query(`
            DROP TABLE "vacation_requests"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."request_status"
        `);
        await queryRunner.query(`
            DROP TABLE "users"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."user_role"
        `);
        await queryRunner.query(`
            DROP TABLE "holidays"
        `);
    }

}