import { DATABASE_NAME } from "@/config/sql";
import { EVENT_REMINDER_CATEGORY, REMINDER_CHANNEL, TASK_REMINDER_CATEGORY } from "@/constants/notifications";
import { FolderType, SQLiteFolderType } from "@/types/database/folder";
import { SessionType } from "@/types/database/session";
import { NotificationSoundType, SettingType, SQLiteSettingType } from "@/types/database/setting";
import { SyncAction } from "@/types/database/sync";
import { SQLiteTaskType, TaskTypeSync } from "@/types/database/task";
import { createId } from "@paralleldrive/cuid2";
import * as Notification from "expo-notifications";
import { openDatabaseAsync } from "expo-sqlite";

async function setNotification(entry: TaskTypeSync, plannedDate: Date | number, setting: SQLiteSettingType | null) {
    let sound: NotificationSoundType | null = null;

    if (setting?.notification_sound) {
        sound = JSON.parse(setting.notification_sound);
    }

    return await Notification.scheduleNotificationAsync({
        content: {
            title: entry.title,
            subtitle: (() => {
                if (entry.type == "task") {
                    return setting?.language == "fr" ? "(Tâche)" : "(Task)";
                }
                return setting?.language == "fr" ? "(Évènement)" : "(Event)";
            })(),
            body: entry.content ?? null,
            sound: sound ? sound.fileName : "sound02.wav",
            categoryIdentifier: entry.type == "task" ? TASK_REMINDER_CATEGORY : EVENT_REMINDER_CATEGORY,
            data: {
                taskId: entry.idTask,
                taskType: entry.type,
            }
        },
        trigger: {
            channelId: `${REMINDER_CHANNEL}${sound ? sound.fileName.split(".").shift()?.toLowerCase() : "sound02"}`,
            type: Notification.SchedulableTriggerInputTypes.DATE,
            date: new Date(plannedDate),
        },
    });
}

export async function pullTask(entry: TaskTypeSync, action: SyncAction) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    try {
        const task: SQLiteTaskType | null = await db.getFirstAsync("SELECT * FROM task WHERE id_task = ?", [entry.idTask]);

        const setting: SQLiteSettingType | null = await db.getFirstAsync("SELECT s.* FROM setting s JOIN user u ON u.id_setting = s.id_setting WHERE id_user = ?", [entry.idUser]);

        const plannedDate = new Date(entry.startAt).getTime() - ((entry.remindBefore ?? 0) * 60 * 1000);

        // Delete

        if (action == SyncAction.DELETE) {
            await db.withTransactionAsync(async () => {
                await db.runAsync("DELETE FROM sync_queue WHERE id_entity = ?", [entry.idTask]);
                await db.runAsync("DELETE FROM task WHERE id_task = ?", [entry.idTask]);
            });
            await Notification.dismissNotificationAsync(task?.notification_id ?? "");
            await Notification.cancelScheduledNotificationAsync(task?.notification_id ?? "");
        }

        // Update

        else if (task && action == SyncAction.INSERT) {
            await db.withTransactionAsync(async () => {
                if (entry.idFolder && entry.folder) {
                    await db.runAsync("INSERT OR IGNORE INTO folder (id_folder, id_user, title, created_at, updated_at) VALUES(?, ?, ?, ?, ?)", [
                        entry.idFolder,
                        entry.folder.idUser,
                        entry.folder.title,
                        String(entry.folder.createdAt),
                        String(entry.folder.updatedAt),
                    ]);
                }

                await db.runAsync("UPDATE task SET id_folder = ?, title = ?, icon = ?, content = ?, done = ?, archived = ?, start_at = ?, end_at = ?, type = ?, pinned = ?, remind_before = ? WHERE id_task = ?", [
                    entry.idFolder ?? null,
                    entry.title ?? null,
                    entry.icon ? JSON.stringify(entry.icon) : null,
                    entry.content ?? null,
                    entry.done != null ? Number(Boolean(entry.done)) : null,
                    entry.archived != null ? Number(Boolean(entry.archived)) : null,
                    new Date(entry.startAt).getTime(),
                    entry.endAt ? new Date(entry.endAt).toString() : null,
                    entry.type,
                    entry.pinned != null ? Number(Boolean(entry.pinned)) : null,
                    entry.remindBefore != null ? Number(entry.remindBefore) : null,
                    task.id_task,
                ]);

                await db.runAsync("DELETE FROM sync_queue WHERE id_entity = ?", [entry.idTask]);
            });

            const notificationChanged = (
                task.start_at !== new Date(entry.startAt).getTime()
                ||
                task.title !== entry.title
                ||
                task.content !== entry.content
                ||
                task.type !== entry.type
                ||
                task.remind_before !== (entry.remindBefore ?? 0)
            );

            if (notificationChanged) {
                if (Date.now() < new Date(plannedDate).getTime()) {
                    const notificationId = await setNotification(entry, plannedDate, setting);

                    await db.runAsync("UPDATE task SET notification_id = ? WHERE id_task = ?", [notificationId, task.id_task]);
                }
                await Notification.cancelScheduledNotificationAsync(task.notification_id);
                await Notification.dismissNotificationAsync(task.notification_id);
            }
        }

        // Insert

        else if (!task) {
            const date = new Date();

            await db.withTransactionAsync(async () => {
                if (entry.idFolder && entry.folder) {
                    await db.runAsync("INSERT OR IGNORE INTO folder (id_folder, id_user, title, created_at, updated_at) VALUES(?, ?, ?, ?, ?)", [
                        entry.idFolder,
                        entry.folder.idUser,
                        entry.folder.title,
                        String(entry.folder.createdAt),
                        String(entry.folder.updatedAt),
                    ]);
                }

                await db.runAsync("INSERT INTO task (id_task, id_folder, title, icon, content, done, archived, start_at, end_at, type, pinned, remind_before, notification_id) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
                    entry.idTask,
                    entry.idFolder ?? null,
                    entry.title ?? null,
                    entry.icon ? JSON.stringify(entry.icon) : null,
                    entry.content ?? null,
                    entry.done != null ? Number(Boolean(entry.done)) : null,
                    entry.archived != null ? Number(Boolean(entry.archived)) : null,
                    new Date(entry.startAt).getTime(),
                    entry.endAt ? new Date(entry.endAt).toString() : null,
                    entry.type,
                    entry.pinned != null ? Number(Boolean(entry.pinned)) : null,
                    entry.remindBefore != null ? Number(entry.remindBefore) : null,
                    createId(),
                ]);

                await db.runAsync("DELETE FROM sync_queue WHERE id_entity = ?", [entry.idTask]);
            });

            if (date.getTime() < new Date(plannedDate).getTime()) {
                const notificationId = await setNotification(entry, plannedDate, setting);

                await db.runAsync("UPDATE task SET notification_id = ? WHERE id_task = ?", [notificationId, entry.idTask]);
            }
        }
    }
    catch (e) {
        console.log("Background update task error :", e);
    }
    finally {
        await db.closeAsync();
    }
}

export async function pullFolder(entry: FolderType, action: SyncAction) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    try {
        const folder: SQLiteFolderType | null = await db.getFirstAsync("SELECT * FROM folder WHERE id_folder = ?", [entry.idFolder]);

        // Delete

        if (action == SyncAction.DELETE) {
            await db.withTransactionAsync(async () => {
                await db.runAsync("DELETE FROM folder WHERE id_folder = ?", [entry.idFolder]);
                await db.runAsync("DELETE FROM sync_queue WHERE id_entity = ?", [entry.idFolder]);
            });
        }

        // Update

        else if (folder && action == SyncAction.INSERT) {
            await db.withTransactionAsync(async () => {
                await db.runAsync("UPDATE folder SET title = ? WHERE id_folder = ?", [entry.title, entry.idFolder]);

                await db.runAsync("DELETE FROM sync_queue WHERE id_entity = ?", [entry.idFolder]);
            });
        }

        // Insert

        else if (!folder) {
            await db.withTransactionAsync(async () => {
                await db.runAsync("INSERT OR IGNORE INTO folder (id_folder, id_user, title, created_at, updated_at) VALUES(?, ?, ?, ?, ?)", [
                    entry.idFolder,
                    entry.idUser,
                    entry.title,
                    String(entry.createdAt),
                    String(entry.updatedAt),
                ]);

                await db.runAsync("DELETE FROM sync_queue WHERE id_entity = ?", [entry.idFolder]);
            });
        }
    }
    catch (e) {
        console.log("Background update task error :", e);
    }
    finally {
        await db.closeAsync();
    }
}

export async function pullSessions(data: SessionType[], idUser: string, idDevice: string) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    try {
        await db.withTransactionAsync(async () => {
            await db.runAsync(`DELETE FROM session WHERE id_device != ? AND id_user = ?`, [idDevice, idUser]);

            const stmt = await db.prepareAsync("INSERT OR IGNORE INTO session (id_session, id_user, id_device, device_name, device_type, device_brand, device_model, sync_cursor, last_connection, created_at) VALUES($idSession, $idUser, $idDevice, $deviceName, $deviceType, $deviceBrand, $deviceModel, $syncCursor, $lastConnection, $createdAt)");

            try {
                await Promise.all(data.map(async (s) => {
                    await stmt.executeAsync({
                        $idSession: s.idSession,
                        $idUser: s.idUser,
                        $idDevice: s.idDevice,
                        $deviceName: s.deviceName,
                        $deviceType: s.deviceType,
                        $deviceBrand: s.deviceBrand,
                        $deviceModel: s.deviceModel,
                        $syncCursor: s.syncCursor,
                        $lastConnection: String(new Date(s.lastConnection)),
                        $createdAt: String(new Date(s.createdAt)),
                    });
                }));
            }
            finally {
                await stmt.finalizeAsync();
            }
        });
    }
    catch (e) {
        console.log("Background update task error :", e);
    }
    finally {
        await db.closeAsync();
    }
}

export async function pullSetting(data: SettingType, idUser: string) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    try {
        await db.withTransactionAsync(async () => {
            const setting: SQLiteSettingType | null = await db.getFirstAsync(`SELECT s.* FROM setting JOIN user u ON u.id_setting = s.id_setting WHERE u.id_user = ?`, [idUser]);

            if (setting) {
                await db.runAsync("UPDATE setting set _2FA = ? WHERE id_setting = ?", [Number(data._2FA), setting.id_setting]);
            }
            else {
                await db.runAsync("INSERT INTO setting (idSetting, language, confirm_before_delete, notification_sound, _2FA, auto_sync, created_at, updated_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?)", [
                    data.idSetting,
                    data.language ?? "en",
                    data.confirmBeforeDelete != null ? Number(Boolean(data.confirmBeforeDelete)) : null,
                    data.notificationSound ? JSON.stringify(data.notificationSound) : null,
                    data._2FA != null ? Number(Boolean(data._2FA)) : null,
                    data.autoSync != null ? Number(Boolean(data.autoSync)) : null,
                    String(new Date(data.createdAt)),
                    String(new Date(data.updatedAt)),
                ]);
            }
        });
    }
    catch (e) {
        console.log("Background update task error :", e);
    }
    finally {
        await db.closeAsync();
    }
}