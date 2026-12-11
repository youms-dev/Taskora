import { LANGUAGE_STORAGE } from "@/constants/async-storage";
import { REFRESH_AUTH, REFRESH_SESSIONS, REFRESH_SETTING } from "@/constants/emitters";
import { EVENT_REMINDER_CATEGORY, REMINDER_CHANNEL, TASK_REMINDER_CATEGORY } from "@/constants/notifications";
import { AUTH_STORE, DEVICE_STORE } from "@/constants/secure-store";
import { emitter } from "@/lib/event-emitter";
import { AuthType } from "@/types/auth";
import { FolderType } from "@/types/database/folder";
import { SessionType } from "@/types/database/session";
import { NotificationSoundType, SettingType, SQLiteSettingType } from "@/types/database/setting";
import { SyncAction, SyncQueueType } from "@/types/database/sync";
import { SQLiteTaskType, TaskType } from "@/types/database/task";
import { UserType } from "@/types/database/user";
import { createId } from "@paralleldrive/cuid2";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notification from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { SQLiteDatabase } from "expo-sqlite";

async function setNotification(entry: Pick<TaskType, "idTask" | "title" | "content" | "type">, plannedDate: Date | number, setting: SQLiteSettingType | null) {
    let sound: NotificationSoundType | null = null;
    const type = entry.type.toLowerCase();

    if (setting?.notification_sound) {
        sound = JSON.parse(setting.notification_sound);
    }

    return await Notification.scheduleNotificationAsync({
        content: {
            title: entry.title,
            subtitle: (() => {
                if (type == "task") {
                    return setting?.language == "fr" ? "(Tâche)" : "(Task)";
                }
                return setting?.language == "fr" ? "(Évènement)" : "(Event)";
            })(),
            body: entry.content,
            sound: sound ? sound.fileName : "sound02.wav",
            categoryIdentifier: type == "task" ? TASK_REMINDER_CATEGORY : EVENT_REMINDER_CATEGORY,
            autoDismiss: true,
            data: {
                taskId: entry.idTask,
                taskType: type,
            }
        },
        trigger: {
            channelId: `${REMINDER_CHANNEL}${sound ? sound.fileName.split(".").shift()?.toLowerCase() : "sound02"}`,
            type: Notification.SchedulableTriggerInputTypes.DATE,
            date: new Date(plannedDate),
        },
    });
}

export async function pullTask(db: SQLiteDatabase, entry: SyncQueueType & {
    task: (Omit<TaskType, "idFolder"> & {
        folder: FolderType | null;
    }) | null,
    cursor: number;
}, idDevice: string) {
    try {
        const task: SQLiteTaskType | null = await db.getFirstAsync("SELECT * FROM task WHERE id_task = ?", [entry.idEntity]);

        const setting: SQLiteSettingType | null = await db.getFirstAsync("SELECT s.* FROM setting s JOIN user u ON u.id_setting = s.id_setting WHERE id_user = ?", [entry.idUser]);

        // Delete

        if (entry.action == SyncAction.DELETE) {
            await db.withTransactionAsync(async () => {
                await db.runAsync("DELETE FROM task WHERE id_task = ?", [entry.idEntity]);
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
                        entry.idUser,
                    ],
                );
            });
            await Notification.dismissNotificationAsync(task?.notification_id ?? "");
            await Notification.cancelScheduledNotificationAsync(task?.notification_id ?? "");
        }

        // Upsert

        else if (entry.task) {
            const plannedDate = new Date(Number(entry.task.startAt)).getTime() - ((entry.task.remindBefore ?? 0) * 60 * 1000);
            const entryType = entry.task.type.toLowerCase();

            await db.withTransactionAsync(async () => {
                if (entry.task?.folder) {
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
                        DO UPDATE SET 
                        title = excluded.title,
                        updated_at = "${String(new Date(entry.task.folder.updatedAt))}"
                        `,
                        [
                            entry.task.folder.idFolder,
                            entry.task.folder.idUser,
                            entry.task.folder.title,
                            String(entry.task.folder.createdAt),
                            String(entry.task.folder.updatedAt),
                        ]
                    );
                }

                if (task) {
                    const notificationChanged = (
                        new Date(task.start_at).getTime() !== new Date(Number(entry.task!.startAt)).getTime()
                        ||
                        task.title !== entry.task!.title
                        ||
                        task.content !== entry.task!.content
                        ||
                        task.type !== entry.task!.type.toLowerCase()
                        ||
                        task.remind_before !== (entry.task!.remindBefore ?? 0)
                    );

                    if (notificationChanged) {
                        if (
                            Date.now() < new Date(plannedDate).getTime()
                            &&
                            !entry.task?.archived
                        ) {
                            const { folder, ...rest } = entry.task!;
                            const notificationId = await setNotification({ ...rest }, plannedDate, setting);

                            await db.runAsync("UPDATE task SET notification_id = ? WHERE id_task = ?", [notificationId, task.id_task]);
                        }
                        await Notification.cancelScheduledNotificationAsync(task.notification_id);
                        await Notification.dismissNotificationAsync(task.notification_id);
                    }
                    else if (entry.task?.archived) {
                        await Notification.cancelScheduledNotificationAsync(task.notification_id);
                        await Notification.dismissNotificationAsync(task.notification_id);
                    }

                    await db.runAsync(`
                        UPDATE task 
                        SET 
                            id_folder = ?, 
                            title = ?, 
                            icon = ?, 
                            content = ?, 
                            done = ?, 
                            archived = ?, 
                            start_at = ?, 
                            end_at = ?, 
                            type = ?, 
                            pinned = ?, 
                            remind_before = ? 
                        WHERE id_task = ?
                        `,
                        [
                            entry.task!.folder?.idFolder ?? null,
                            entry.task!.title ?? null,
                            entry.task!.icon ? (typeof entry.task!.icon != "string" ? JSON.stringify(entry.task!.icon) : entry.task!.icon) : null,
                            entry.task!.content ?? null,
                            entryType == "task" ? Number(Boolean(entry.task!.done)) : null,
                            entryType == "task" ? Number(Boolean(entry.task!.archived)) : null,
                            new Date(Number(entry.task!.startAt)).getTime(),
                            entry.task!.endAt ? String(new Date(entry.task!.endAt)) : null,
                            entry.task!.type.toLowerCase(),
                            entryType == "task" ? Number(Boolean(entry.task!.pinned && !entry.task!.archived)) : null,
                            entryType == "event" ? (entry.task!.remindBefore ?? 5) : null,
                            entry.idEntity,
                        ]
                    );
                }
                else {
                    let notificationId = createId();

                    if (
                        Date.now() < new Date(plannedDate).getTime()
                        &&
                        !entry.task?.archived
                    ) {
                        const { folder, ...rest } = entry.task!;
                        notificationId = await setNotification({ ...rest }, plannedDate, setting);
                    }

                    await db.runAsync(`
                        INSERT INTO task (
                            id_task,
                            id_user,
                            id_folder,
                            title,
                            icon,
                            content,
                            done,
                            archived,
                            start_at,
                            end_at,
                            type,
                            pinned,
                            remind_before,
                            notification_id
                        )
                        VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        `,
                        [
                            entry.task!.idTask,
                            entry.task!.idUser,
                            entry.task!.folder?.idFolder ?? null,
                            entry.task!.title ?? null,
                            entry.task!.icon ? (typeof entry.task!.icon != "string" ? JSON.stringify(entry.task!.icon) : entry.task!.icon) : null,
                            entry.task!.content ?? null,
                            entryType == "task" ? Number(Boolean(entry.task!.done)) : null,
                            entryType == "task" ? Number(Boolean(entry.task!.archived)) : null,
                            new Date(Number(entry.task!.startAt)).getTime(),
                            entry.task!.endAt ? String(new Date(entry.task!.endAt)) : null,
                            entry.task!.type.toLowerCase(),
                            entryType == "task" ? Number(Boolean(entry.task!.pinned && !entry.task!.archived)) : null,
                            entryType == "event" ? (entry.task!.remindBefore ?? 5) : null,
                            notificationId,
                        ]
                    );
                }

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
                        entry.idUser,
                    ],
                );
            });
        }
    }
    catch (e) {
        console.error("[pullTask] échec :", e);
    }
}

export async function pullFolder(db: SQLiteDatabase, entry: SyncQueueType & {
    folder: FolderType | null,
    cursor: number;
}, idDevice: string) {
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
                        entry.idUser,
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
                        entry.idUser,
                    ],
                );
            });
        }
    }
    catch (e) {
        console.error("[pullFolder] échec :", e);
    }
}

export async function pullSessions(db: SQLiteDatabase, data: SessionType[]): Promise<"success" | "error"> {
    const idDevice = await SecureStore.getItemAsync(DEVICE_STORE);

    if (!idDevice) return "error";

    try {
        await db.withTransactionAsync(async () => {
            await db.runAsync(`
                DELETE FROM session
                WHERE id_device != ?
                `,
                [
                    idDevice,
                ],
            );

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

        return "success";
    }
    catch (e) {
        console.error("[pullSessions] échec :", e);
        return "error";
    }
}

export async function pullSetting(db: SQLiteDatabase, data: Omit<SettingType, "notificationSound">, idUser: string): Promise<"success" | "error"> {
    try {
        await db.withTransactionAsync(async () => {
            const setting: SQLiteSettingType | null = await db.getFirstAsync(`
                SELECT s.* 
                FROM setting s 
                JOIN user u 
                ON u.id_setting = s.id_setting 
                WHERE u.id_user = ?
                `,
                [
                    idUser,
                ]
            );
            const lng = data.language && (data.language == "fr" || data.language == "en") ? data.language : null;

            if (!lng) {
                await AsyncStorage.removeItem(LANGUAGE_STORAGE);
            }
            else {
                await AsyncStorage.setItem(LANGUAGE_STORAGE, lng);
            }

            if (setting) {
                await db.runAsync(`
                    UPDATE setting 
                    set 
                        language = ?, 
                        confirm_before_delete = ?, 
                        auto_sync = ?, 
                        _2FA = ?, 
                        updated_at = ? 
                    WHERE id_setting = ?
                    `,
                    [
                        lng,
                        Number(Boolean(data.confirmBeforeDelete)),
                        Number(Boolean(data.autoSync)),
                        Number(Boolean(data._2FA)),
                        String(new Date(data.updatedAt)),
                        setting.id_setting,
                    ]
                );
            }
            else {
                await db.runAsync(`
                    INSERT INTO setting (
                        id_setting,
                        language,
                        confirm_before_delete,
                        _2FA,
                        auto_sync,
                        created_at,
                        updated_at
                    ) 
                    VALUES(?, ?, ?, ?, ?, ?, ?, ?)
                    `,
                    [
                        data.idSetting,
                        lng,
                        Number(Boolean(data.confirmBeforeDelete)),
                        Number(Boolean(data._2FA)),
                        Number(Boolean(data.autoSync)),
                        String(new Date(data.createdAt)),
                        String(new Date(data.updatedAt)),
                    ]
                );

                await db.runAsync(`
                    UPDATE user
                    SET id_setting = ?
                    WHERE id_user = ?
                    `,
                    [
                        data.idSetting,
                        idUser,
                    ]
                );
            }
        });

        emitter.emit(REFRESH_SETTING);

        return "success";
    }
    catch (e) {
        console.error("[pullSetting] échec :", e);
        return "error";
    }
}

export async function pullUser(db: SQLiteDatabase, data: Omit<UserType, "idSetting">, idUser: string): Promise<"success" | "error"> {
    try {
        const user: SQLiteSettingType | null = await db.getFirstAsync(`
            SELECT * 
            FROM user 
            WHERE id_user = ?
            `,
            [
                idUser
            ]
        );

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

        return "success";
    }
    catch (e) {
        console.error("[pullUser] échec :", e);
        return "error";
    }
}

export async function rescheduleTaskNotifications(db: SQLiteDatabase, idUser: string): Promise<void> {
    try {
        const setting: SQLiteSettingType | null = await db.getFirstAsync(`
            SELECT s.* 
            FROM setting s 
            JOIN user u 
            ON u.id_setting = s.id_setting 
            WHERE u.id_user = ?
            `,
            [
                idUser,
            ]
        );

        const scheduled = new Set(
            (await Notification.getAllScheduledNotificationsAsync()).map(notification => notification.identifier)
        );

        const tasks: SQLiteTaskType[] = await db.getAllAsync(`
            SELECT * 
            FROM task 
            WHERE 
                start_at > ?
            AND 
                (done IS NULL OR done = 0)
            AND 
                (archived IS NULL OR archived = 0)
            `,
            [
                Date.now(),
            ]
        );

        for (const task of tasks) {
            if (scheduled.has(task.notification_id)) continue;

            const plannedDate = task.start_at - ((task.remind_before ?? 0) * 60 * 1000);

            if (plannedDate <= Date.now()) continue;

            const notificationId = await setNotification({
                idTask: task.id_task,
                title: task.title,
                content: task.content,
                type: task.type,
            }, plannedDate, setting);

            await db.runAsync("UPDATE task SET notification_id = ? WHERE id_task = ?", [notificationId, task.id_task]);
        }
    }
    catch (e) {
        console.error("[rescheduleTaskNotifications] échec :", e);
    }
}