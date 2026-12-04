import { DATABASE_NAME } from "@/config/sql";
import { AUTH_STORE } from "@/constants/secure-store";
import { AuthType } from "@/types/auth";
import { SyncAction, SyncTable } from "@/types/database/sync";
import { TaskType } from "@/types/database/task";
import { createId } from "@paralleldrive/cuid2";
import * as SecureStore from "expo-secure-store";
import { openDatabaseAsync } from "expo-sqlite";

export async function backgroundUpdateTaskNotification(id: TaskType["idTask"], notification: TaskType["notificationId"], type: TaskType["type"]) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    console.log("Update");

    try {
        await db.runAsync(`
            UPDATE task 
            SET notification_id = ? 
            WHERE id_task = ? 
            AND type = ?
            `,
            [
                notification,
                id,
                type
            ]
        );
    }
    finally {
        await db.closeAsync();
    }
}

export async function backgroundMarkTaskDone(id: TaskType["idTask"]) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    console.log("Mark done");

    try {
        const auth = await SecureStore.getItemAsync(AUTH_STORE);
        let authData: AuthType | null = null;

        if (auth) {
            authData = JSON.parse(auth);
        }

        if (!authData) return;

        await db.withTransactionAsync(async () => {
            await db.runAsync("UPDATE task SET done = ? WHERE id_task = ? AND type = ?", [1, id, "task"]);

            await db.runAsync(`
                DELETE FROM sync_queue 
                WHERE id_entity = ?
                AND id_user = ?
                `,
                [
                    id,
                    authData.user.id,
                ]
            );

            await db.runAsync(`
                    INSERT INTO sync_queue (
                        id,
                        id_user,
                        id_entity, 
                        entity_table, 
                        action
                    )
                    VALUES (?, ?, ?, ?, ?)
                    `,
                [
                    createId(),
                    authData.user.id,
                    id,
                    SyncTable.TASK,
                    SyncAction.INSERT,
                ]
            );
        });
    }
    catch (e) {
        console.log("Background mark task done error :", e);
    }
    finally {
        await db.closeAsync();
    }
}

export async function backgroundDeleteTask(id: TaskType["idTask"], type: TaskType["type"]) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    console.log("Delete");

    try {
        const auth = await SecureStore.getItemAsync(AUTH_STORE);
        let authData: AuthType | null = null;

        if (auth) {
            authData = JSON.parse(auth);
        }

        if (!authData) return;

        await db.withTransactionAsync(async () => {
            await db.runAsync(`
                DELETE FROM task 
                WHERE id_task = ? 
                AND type = ?
                `,
                [
                    id,
                    type
                ]
            );

            await db.runAsync(`
                DELETE FROM sync_queue 
                WHERE id_entity = ?
                AND id_user = ?
                `,
                [
                    id,
                    authData.user.id,
                ]
            );

            await db.runAsync(`
                    INSERT INTO sync_queue (
                        id,
                        id_user,
                        id_entity, 
                        entity_table, 
                        action
                    )
                    VALUES (?, ?, ?, ?, ?)
                    `,
                [
                    createId(),
                    authData.user.id,
                    id,
                    SyncTable.TASK,
                    SyncAction.DELETE,
                ]
            );
        });
    }
    finally {
        await db.closeAsync();
    }
}