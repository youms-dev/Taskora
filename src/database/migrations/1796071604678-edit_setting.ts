import { MigrationInterface, QueryRunner } from "typeorm";

export class EditSetting1796071604678 implements MigrationInterface {
    name = 'EditSetting1796071604678'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "setting" DROP COLUMN "language"`);
        await queryRunner.query(`ALTER TABLE "setting" ADD "language" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "setting" DROP COLUMN "language"`);
        await queryRunner.query(`ALTER TABLE "setting" ADD "language" character varying`);
    }

}
