import { MigrationInterface, QueryRunner } from "typeorm";

export class ProtectAuditTrail1798301932011 implements MigrationInterface {
    name = 'ProtectAuditTrail1798301932011'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "vacation_requests" DROP CONSTRAINT "FK_0599c957d6d52b2315b7bda159c"
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history" DROP CONSTRAINT "FK_aff1e69478b428d835980cc44a3"
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history" DROP CONSTRAINT "FK_efc40c814a6f3444a796a6226cb"
        `);
        await queryRunner.query(`
            ALTER TABLE "vacation_requests"
            ADD CONSTRAINT "FK_0599c957d6d52b2315b7bda159c" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history"
            ADD CONSTRAINT "FK_aff1e69478b428d835980cc44a3" FOREIGN KEY ("requestId") REFERENCES "vacation_requests"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history"
            ADD CONSTRAINT "FK_efc40c814a6f3444a796a6226cb" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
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
            ALTER TABLE "vacation_requests" DROP CONSTRAINT "FK_0599c957d6d52b2315b7bda159c"
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history"
            ADD CONSTRAINT "FK_efc40c814a6f3444a796a6226cb" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "request_status_history"
            ADD CONSTRAINT "FK_aff1e69478b428d835980cc44a3" FOREIGN KEY ("requestId") REFERENCES "vacation_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "vacation_requests"
            ADD CONSTRAINT "FK_0599c957d6d52b2315b7bda159c" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

}
