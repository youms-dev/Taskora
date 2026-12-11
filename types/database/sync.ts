export type SyncQueueType = {
    id: string;
    idUser: string;
    idEntity: string;
    entityTable: SyncTable;
    action: SyncAction;
    createdAt: Date;
}

export type SQLiteSyncQueueType = {
    id: string;
    id_user: string;
    id_entity: string;
    entity_table: SyncTable;
    action: SyncAction;
    created_at: Date;
}

export enum SyncTable {
    TASK = "TASK",
    FOLDER = "FOLDER",
    SETTING = "SETTING",
} 

export enum SyncAction {
    INSERT = "INSERT",
    DELETE = "DELETE",
} 