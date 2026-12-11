import { api } from "@/lib/axios";
import { AuthType } from "@/types/auth";
import { FolderType, SQLiteFolderType } from "@/types/database/folder";
import { SQLiteSettingType } from "@/types/database/setting";
import { SQLiteSyncQueueType, SyncAction, SyncQueueType, SyncTable } from "@/types/database/sync";
import { SQLiteTaskType, TaskType } from "@/types/database/task";
import { SQLiteDatabase } from "expo-sqlite";

export async function pushTasks(db: SQLiteDatabase, auth: AuthType): Promise<"success" | "error"> {
    try {
        const data: SQLiteSyncQueueType[] = await db.getAllAsync(`
                SELECT * 
                FROM sync_queue 
                WHERE id_user = ?
                AND entity_table = ?
                ORDER BY created_at ASC
            `,
            [
                auth.user.id,
                SyncTable.TASK,
            ]
        );
        const tasks: (Pick<SyncQueueType, "idEntity" | "action"> & {
            task: (Omit<TaskType, "notificationId" | "startAt" | "endAt" | "type"> & {
                startAt: string;
                endAt: string | null;
                type: string;
                folder: FolderType | null;
            }) | null;
        })[] = [];

        let error = false;

        if (data.length > 0) {
            for (const item of data) {
                const base = {
                    idEntity: item.id_entity,
                    action: item.action,
                }

                if (item.action == SyncAction.INSERT) {
                    const task: SQLiteTaskType | null = await db.getFirstAsync(`
                                SELECT *
                                FROM task
                                WHERE id_task = ?
                            `,
                        [
                            item.id_entity,
                        ]
                    );

                    if (task) {
                        const { id_task, id_folder, id_user, start_at, end_at, remind_before, done, archived, pinned, type, created_at, updated_at, ...rest } = task;

                        const taskBase = {
                            ...rest,
                            idTask: id_task,
                            idFolder: id_folder,
                            idUser: id_user,
                            done: type == "task" ? Boolean(done) : null,
                            archived: type == "task" ? Boolean(archived) : null,
                            pinned: type == "task" ? Boolean(pinned) : null,
                            startAt: String(new Date(start_at)),
                            endAt: type == "event" ? String(new Date(end_at ?? new Date())) : null,
                            remindBefore: type == "event" ? (remind_before ?? 5) : null,
                            type: type.toUpperCase(),
                            createdAt: created_at,
                            updatedAt: updated_at,
                        }

                        if (task.id_folder) {
                            const folder: SQLiteFolderType | null = await db.getFirstAsync(`
                                    SELECT *
                                    FROM folder
                                    WHERE id_folder = ?
                                `,
                                [
                                    task.id_folder,
                                ]
                            );

                            if (folder) {
                                const { id_folder, id_user, created_at, updated_at, ...rest } = folder;

                                tasks.push({
                                    ...base,
                                    task: {
                                        ...taskBase,
                                        folder: {
                                            ...rest,
                                            idFolder: id_folder,
                                            idUser: id_user,
                                            createdAt: created_at,
                                            updatedAt: updated_at,
                                        },
                                    },
                                });
                            }
                        }
                        else {
                            tasks.push({
                                ...base,
                                task: {
                                    ...taskBase,
                                    folder: null,
                                },
                            });
                        }
                    }

                }
                else {
                    tasks.push({
                        ...base,
                        task: null,
                    });
                }
            }

            if (tasks.length > 0) {
                const limit = 10;

                for (let i = 0; i < tasks.length; i += limit) {
                    let items = tasks.slice(i, i + limit);

                    try {
                        await api.post("/task/push", {
                            tasks: items,
                        });

                        const placeholders = items.map(() => "?").join(",");

                        await db.runAsync(`DELETE FROM sync_queue WHERE id_entity IN (${placeholders})`, [...items.map((item) => item.idEntity)]);
                    }
                    catch (e) {
                        console.error("[pushTasks] envoi d'un lot échoué :", e);
                        error = true;
                    }
                }
            }
        }

        if (error) {
            return "error";
        }
        return "success";
    }
    catch (e) {
        console.error("[pushTasks] échec :", e);
        return "error";
    }
}

export async function pushFolders(db: SQLiteDatabase, auth: AuthType): Promise<"success" | "error"> {
    try {
        const data: SQLiteSyncQueueType[] = await db.getAllAsync(`
                SELECT * 
                FROM sync_queue 
                WHERE id_user = ?
                AND entity_table = ?
                ORDER BY created_at ASC
            `,
            [
                auth.user.id,
                SyncTable.FOLDER,
            ]
        );
        const folders: (Pick<SyncQueueType, "idEntity" | "action"> & {
            folder: FolderType | null;
        })[] = [];

        let error = false;

        if (data.length > 0) {
            for (const item of data) {
                const base = {
                    idEntity: item.id_entity,
                    action: item.action,
                }

                if (item.action == SyncAction.INSERT) {
                    const folder: SQLiteFolderType | null = await db.getFirstAsync(`
                                SELECT *
                                FROM folder
                                WHERE id_folder = ?
                            `,
                        [
                            item.id_entity,
                        ]
                    );

                    if (folder) {
                        const { id_folder, id_user, created_at, updated_at, ...rest } = folder;

                        folders.push({
                            ...base,
                            folder: {
                                ...rest,
                                idFolder: id_folder,
                                idUser: id_user,
                                createdAt: created_at,
                                updatedAt: updated_at,
                            },
                        });
                    }
                }
                else {
                    folders.push({
                        ...base,
                        folder: null,
                    });
                }
            }

            if (folders.length > 0) {
                const limit = 10;

                for (let i = 0; i < folders.length; i += limit) {
                    let items = folders.slice(i, i + limit);

                    try {
                        await api.post("/folder/push", {
                            folders: items,
                        });

                        const placeholders = items.map(() => "?").join(",");

                        await db.runAsync(`DELETE FROM sync_queue WHERE id_entity IN (${placeholders})`, [...items.map((item) => item.idEntity)]);
                    }
                    catch (e) {
                        console.error("[pushFolders] envoi d'un lot échoué :", e);
                        error = true;
                    }
                }
            }
        }

        if (error) {
            return "error";
        }
        return "success";
    }
    catch (e) {
        console.error("[pushFolders] échec :", e);
        return "error";
    }
}

export async function pushSetting(setting: SQLiteSettingType | null): Promise<"success" | "error"> {
    try {
        if (!setting) {
            return "error";
        }

        await api.post("/setting/push", {
            language: setting.language,
            confirmBeforeDelete: Boolean(setting.confirm_before_delete),
            autoSync: Boolean(setting.auto_sync),
        });

        return "success";
    }
    catch (e) {
        console.error("[pushSetting] échec :", e);
        return "error";
    }
}