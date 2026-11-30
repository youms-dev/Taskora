import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

export enum EntityTable {
    TASK = "TASK",
    FOLDER = "FOLDER",
}

export enum SyncAction {
    INSERT = "INSERT",
    DELETE = "DELETE",
}

@Entity()
export class SyncChanges {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({
        name: "id_entity",
    })
    idEntity: string;

    @Column({
        generated: "increment",
    })
    cursor: number;

    @Column({
        type: "enum",
        enum: EntityTable,
    })
    entity_table: EntityTable;

    @Column({
        type: "enum",
        enum: SyncAction,
    })
    action: SyncAction;

    @CreateDateColumn({
        name: "created_at",
    })
    createdAt?: Date;

    @ManyToOne(() => User, (user) => user.syncChanges, {
        onDelete: "CASCADE",
        nullable: true,
    })
    @JoinColumn({
        name: "id_user",
    })
    user: User;
}