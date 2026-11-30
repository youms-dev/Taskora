import { MigrationInterface, QueryRunner } from "typeorm";

export class EditSyncChanges1796037731253 implements MigrationInterface {
    name = 'EditSyncChanges1796037731253'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "sync_changes" ADD "id_user" uuid`);
        await queryRunner.query(`ALTER TABLE "sync_changes" ADD CONSTRAINT "FK_aab1a54be002b91ebdc803c67a5" FOREIGN KEY ("id_user") REFERENCES "user"("id_user") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "sync_changes" DROP CONSTRAINT "FK_aab1a54be002b91ebdc803c67a5"`);
        await queryRunner.query(`ALTER TABLE "sync_changes" DROP COLUMN "id_user"`);
    }

}
