import { MigrationInterface, QueryRunner } from "typeorm";

export class EditFolderAndTaskIds1796225877316 implements MigrationInterface {
    name = 'EditFolderAndTaskIds1796225877316'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task" DROP CONSTRAINT "FK_e848f634f39be6f058b972b040d"`);
        await queryRunner.query(`ALTER TABLE "folder" ALTER COLUMN "id_folder" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "folder" ALTER COLUMN "id_folder" TYPE character varying USING "id_folder"::character varying`);
        await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "id_folder" TYPE character varying USING "id_folder"::character varying`);
        await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "id_task" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "id_task" TYPE character varying USING "id_task"::character varying`);
        await queryRunner.query(`ALTER TABLE "task" ADD CONSTRAINT "FK_e848f634f39be6f058b972b040d" FOREIGN KEY ("id_folder") REFERENCES "folder"("id_folder") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task" DROP CONSTRAINT "FK_e848f634f39be6f058b972b040d"`);
        await queryRunner.query(`ALTER TABLE "folder" ALTER COLUMN "id_folder" TYPE uuid USING "id_folder"::uuid`);
        await queryRunner.query(`ALTER TABLE "folder" ALTER COLUMN "id_folder" SET DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "id_folder" TYPE uuid USING "id_folder"::uuid`);
        await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "id_task" TYPE uuid USING "id_task"::uuid`);
        await queryRunner.query(`ALTER TABLE "task" ALTER COLUMN "id_task" SET DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "task" ADD CONSTRAINT "FK_e848f634f39be6f058b972b040d" FOREIGN KEY ("id_folder") REFERENCES "folder"("id_folder") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
