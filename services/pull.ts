import { DATABASE_NAME } from "@/config/sql";
import { LANGUAGE_STORAGE } from "@/constants/async-storage";
import { EVENTS_CHANGED, FOLDERS_CHANGED, REFRESH_AUTH, REFRESH_SESSIONS, REFRESH_SETTING, TASKS_CHANGED } from "@/constants/emitters";
import { EVENT_REMINDER_CATEGORY, REMINDER_CHANNEL, TASK_REMINDER_CATEGORY } from "@/constants/notifications";
import { AUTH_STORE } from "@/constants/secure-store";
import { emitter } from "@/lib/event-emitter";
import { AuthType } from "@/types/auth";
import { FolderType } from "@/types/database/folder";
import { SessionType } from "@/types/database/session";
import { NotificationSoundType, SettingType, SQLiteSettingType } from "@/types/database/setting";
import { SyncAction, SyncQueueType } from "@/types/database/sync";
import { SQLiteTaskType, TaskTypeSync } from "@/types/database/task";
import { UserType } from "@/types/database/user";
import { createId } from "@paralleldrive/cuid2";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notification from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { openDatabaseAsync, SQLiteDatabase } from "expo-sqlite";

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
        console.log("Background pull task error :", e);
    }
    finally {
        await db.closeAsync();
    }
}

export async function pullFolder(db: SQLiteDatabase, entry: SyncQueueType & {
    folder: FolderType | null,
    cursor: number;
}, idDevice: string, idUser: string) {
    try {
        // Delete

        if (entry.action == SyncAction.DELETE) {
            await db.withTransactionAsync(async () => {
                await db.runAsync("DELETE FROM folder WHERE id_folder = ?", [entry.idEntity]);
                await db.runAsync("DELETE FROM sync_queue WHERE id_entity = ?", [entry.idEntity]);

                await db.runAsync(`
                    UPDATE session 
                    SET sync_cursor = ?
                    WHERE 
                        id_device = ?
                    AND 
                        id_user = ?
                `,
                    [
                        entry.cursor,
                        idDevice,
                        idUser,
                    ],
                );
            });
        }

        // Upsert

        else if (entry.folder) {
            await db.withTransactionAsync(async () => {
                await db.runAsync(`
                    INSERT INTO folder (
                        id_folder, 
                        id_user, 
                        title, 
                        created_at, 
                        updated_at
                    ) 
                    VALUES(?, ?, ?, ?, ?)
                    ON CONFLICT (id_folder)
                    DO UPDATE SET title = excluded.title
                    `,
                    [
                        entry.folder?.idFolder ?? "",
                        entry.folder?.idUser ?? "",
                        entry.folder?.title ?? "",
                        String(entry.folder?.createdAt ?? new Date()),
                        String(entry.folder?.updatedAt ?? new Date()),
                    ]);

                await db.runAsync("DELETE FROM sync_queue WHERE id_entity = ?", [entry.folder?.idFolder ?? ""]);

                await db.runAsync(`
                    UPDATE session 
                    SET sync_cursor = ?
                    WHERE 
                        id_device = ?
                    AND 
                        id_user = ?
                `,
                    [
                        entry.cursor,
                        idDevice,
                        idUser,
                    ],
                );
            });
        }
    }
    catch (e) {
        console.log("Background pull folder error :", e);
    }
}

export async function pullSessions(data: SessionType[]) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    try {
        await db.withTransactionAsync(async () => {
            await Promise.all(data.map(async (s) => {
                await db.runAsync(
                    `INSERT INTO session (
                        id_session,
                        id_user,
                        id_device,
                        device_name,
                        device_type,
                        device_brand,
                        device_model,
                        sync_cursor,
                        last_connection,
                        created_at
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id_session)
                    DO UPDATE SET sync_cursor = excluded.sync_cursor`,
                    [
                        s.idSession,
                        s.idUser,
                        s.idDevice,
                        s.deviceName,
                        s.deviceType,
                        s.deviceBrand,
                        s.deviceModel,
                        s.syncCursor,
                        String(new Date(s.lastConnection)),
                        String(new Date(s.createdAt)),
                    ]
                );
            }));
        });

        emitter.emit(REFRESH_SESSIONS);
    }
    catch (e) {
        console.log("Background pull session error :", e);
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
            const setting: SQLiteSettingType | null = await db.getFirstAsync(`SELECT s.* FROM setting s JOIN user u ON u.id_setting = s.id_setting WHERE u.id_user = ?`, [idUser]);

            if (!data.language) {
                await AsyncStorage.removeItem(LANGUAGE_STORAGE);
            }
            else {
                await AsyncStorage.setItem(LANGUAGE_STORAGE, data.language);
            }

            if (setting) {
                await db.runAsync("UPDATE setting set language = ?, confirm_before_delete = ?, auto_sync = ?, _2FA = ?, updated_at = ? WHERE id_setting = ?", [
                    data.language ?? null,
                    data.confirmBeforeDelete ? Number(data.confirmBeforeDelete) : null,
                    data.autoSync ? Number(data.autoSync) : null,
                    data._2FA ? Number(data._2FA) : null,
                    String(new Date(data.updatedAt)),
                    setting.id_setting,
                ]);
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

        emitter.emit(REFRESH_SETTING);
    }
    catch (e) {
        console.log("Background update task error :", e);
    }
    finally {
        await db.closeAsync();
    }
}

export async function pullUser(data: UserType, idUser: string) {
    const db = await openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    try {
        const user: SQLiteSettingType | null = await db.getFirstAsync(`SELECT * FROM user WHERE id_user = ?`, [idUser]);

        if (user) {
            await db.runAsync("UPDATE user SET name = ?, email = ?, photo = ?, provider = ?, updated_at = ? WHERE id_user = ?", [
                data.name ?? null,
                data.email,
                data.photo ?? null,
                data.provider ?? null,
                String(data.updatedAt),
                data.idUser,
            ]);
        }

        const auth = await SecureStore.getItemAsync(AUTH_STORE);

        if (auth) {
            const authData = JSON.parse(auth) as AuthType;

            await SecureStore.setItemAsync(AUTH_STORE, JSON.stringify({
                ...authData,
                user: {
                    ...authData.user,
                    email: data.email,
                    photo: data.photo ?? null,
                }
            } as AuthType));
        }

        emitter.emit(REFRESH_AUTH);
    }
    catch (e) {
        console.log("Background update task error :", e);
    }
    finally {
        await db.closeAsync();
    }
}