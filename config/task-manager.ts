import { LANGUAGE_STORAGE } from "@/constants/async-storage";
import { EVENTS_CHANGED, FOLDERS_CHANGED, TASKS_CHANGED } from "@/constants/emitters";
import { DELETE_CATEGORY, MARK_DONE_CATEGORY, SNOOZE_CATEGORY, SYNC_CHANNEL } from "@/constants/notifications";
import { AUTH_STORE, DEVICE_STORE } from "@/constants/secure-store";
import { api } from "@/lib/axios";
import { emitter } from "@/lib/event-emitter";
import { backgroundDeleteTask, backgroundMarkTaskDone, backgroundUpdateTaskNotification } from "@/services/notification";
import { pullFolder, pullSessions, pullSetting, pullTask, pullUser, rescheduleTaskNotifications } from "@/services/pull";
import { pushFolders, pushSetting, pushTasks } from "@/services/push";
import { AuthType } from "@/types/auth";
import { FolderType } from "@/types/database/folder";
import { SessionType, SQLiteSessionType } from "@/types/database/session";
import { SettingType, SQLiteSettingType } from "@/types/database/setting";
import { SyncQueueType, SyncTable } from "@/types/database/sync";
import { TaskType } from "@/types/database/task";
import { UserType } from "@/types/database/user";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as BackgroundTask from "expo-background-task";
import * as Notification from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import * as SQLite from "expo-sqlite";
import * as TaskManager from "expo-task-manager";
import { DATABASE_NAME } from "./sql";

export const NOTIFICATION_BACKGROUND_MANAGEMENT = "notification-background-management";
export const BACKGROUND_TASK_MANAGEMENT = "background-task-management";

TaskManager.defineTask<Notification.NotificationTaskPayload>(NOTIFICATION_BACKGROUND_MANAGEMENT, async ({ data, error }) => {
    if (error || !("actionIdentifier" in data) || !("notification" in data)) {
        return;
    }

    const { actionIdentifier, notification } = data;
    const notificationId = notification.request.identifier;
    const notificationData = (notification.request.content as Notification.NotificationContent & { dataString?: string; }).dataString;

    if (!notificationData || typeof notificationData != "string") {
        return;
    }

    const taskData = JSON.parse(notificationData) as {
        taskId: string;
        taskType: string;
    };

    if (!taskData.taskId || !taskData.taskType || typeof taskData.taskId != "string" || (taskData.taskType != "event" && taskData.taskType != "task")) {
        return;
    }

    const taskId = taskData.taskId;
    const taskType = taskData.taskType;

    await Notification.dismissNotificationAsync(notificationId);

    if (actionIdentifier === MARK_DONE_CATEGORY && taskType == "task") {
        await backgroundMarkTaskDone(taskId);
    }
    else if (actionIdentifier === SNOOZE_CATEGORY && taskType == "event") {
        const newNotificationId = await Notification.scheduleNotificationAsync({
            content: {
                title: notification.request.content.title,
                subtitle: notification.request.content.subtitle,
                body: notification.request.content.body,
                sound: notification.request.content.sound ?? "sound02.wav",
                categoryIdentifier: notification.request.content.categoryIdentifier ?? "reminder",
                data: {
                    taskId,
                    taskType,
                }
            },
            trigger: {
                type: Notification.SchedulableTriggerInputTypes.TIME_INTERVAL,
                channelId: (notification.request.trigger as Notification.NotificationTriggerInput)?.channelId ?? "reminder_sound02",
                seconds: 60 * 5,
            },
        });

        if (!taskId || !taskType) {
            return;
        }

        await backgroundUpdateTaskNotification(taskId, newNotificationId, taskType);
    }
    else if (actionIdentifier === DELETE_CATEGORY) {
        await backgroundDeleteTask(taskId, taskType);
    }
});

TaskManager.defineTask(BACKGROUND_TASK_MANAGEMENT, async ({ error }) => {
    if (error) {
        return BackgroundTask.BackgroundTaskResult.Failed;
    }

    const authData = await SecureStore.getItemAsync(AUTH_STORE);

    if (!authData) {
        return BackgroundTask.BackgroundTaskResult.Success;
    }

    const auth: AuthType = JSON.parse(authData);

    const lng = await AsyncStorage.getItem(LANGUAGE_STORAGE) as "en" | "fr" | null;

    const syncingNotificationId = await Notification.scheduleNotificationAsync({
        content: {
            autoDismiss: false,
            sticky: true,
            priority: Notification.AndroidNotificationPriority.LOW,
            title: lng == "fr" ? "Synchronisation des données en cours..." : "Data synchronization in progress...",
            sound: false,
        },
        trigger: {
            channelId: SYNC_CHANNEL,
        },
    });

    let result: "error" | "success" = "success";
    let db: SQLite.SQLiteDatabase | null = null;

    try {
        db = await SQLite.openDatabaseAsync(DATABASE_NAME, {
            useNewConnection: true,
        });
    }
    catch {
        await Notification.dismissNotificationAsync(syncingNotificationId);
    }

    if (db) {
        try {
            const { data: user } = await api.post<Omit<UserType, "idSetting"> & { setting: Omit<SettingType, "notificationSound"> }>("/user");

            const { setting, ...rest } = user;

            result = await pullPush(auth, db, setting);

            const pushResult = await pushData(auth, db);

            if (pushResult == "error") {
                result = "error";
            }

            const pullResult = await pullData(auth, db);

            if (pullResult == "error") {
                result = "error";
            }
        }
        catch {
            result = "error";
        }
        finally {
            try {
                await db.closeAsync();
            }
            finally {
                await Notification.dismissNotificationAsync(syncingNotificationId);
            }
        }
    }

    if (result == "error") {
        return BackgroundTask.BackgroundTaskResult.Failed;
    }
    return BackgroundTask.BackgroundTaskResult.Success;
});

export async function registerBackgroundTasks() {
    const isNotificationsTaskRegistered = await TaskManager.isTaskRegisteredAsync(NOTIFICATION_BACKGROUND_MANAGEMENT);
    const isBackgroundTaskRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_MANAGEMENT);

    if (!isNotificationsTaskRegistered) {
        await Notification.registerTaskAsync(NOTIFICATION_BACKGROUND_MANAGEMENT);
    }

    if (!isBackgroundTaskRegistered) {
        await BackgroundTask.registerTaskAsync(BACKGROUND_TASK_MANAGEMENT, {
            minimumInterval: 15,
        });
    }
}

registerBackgroundTasks();

export async function pullData(auth: AuthType, db: SQLite.SQLiteDatabase, force: boolean = false): Promise<"error" | "success"> {
    try {

        let errorOccurred = false;

        // User

        const { data: user } = await api.post<Omit<UserType, "idSetting"> & { setting: Omit<SettingType, "notificationSound"> }>("/user");

        const { setting, ...rest } = user;

        const pullUserResult = await pullUser(db, { ...rest }, auth.user.id);

        if (pullUserResult == "error") {
            errorOccurred = true;
        }

        // Sessions

        const { data: sessions } = await api.post<SessionType[]>("/session/list");

        const idDevice = await SecureStore.getItemAsync(DEVICE_STORE) ?? "";

        await pullSessions(db, sessions.filter(s => s.idDevice != idDevice));

        const session: SQLiteSessionType | null = await db.getFirstAsync(`
            SELECT * FROM session 
            WHERE 
                id_user = ?
            AND  
                id_device = ?
            `,
            [
                auth.user.id,
                idDevice,
            ]
        );

        if (!setting.autoSync && !force) {
            return "success";
        }

        // Folders 

        let foldersLength = 0;
        let pullFolders = true;
        const pullFoldersLimit = 10;

        try {
            while (pullFolders) {
                const { data: folders } = await api.post<(SyncQueueType & {
                    idUser: string;
                    cursor: number;
                    folder: FolderType | null,
                })[]>(`/folder/pull?skip=${foldersLength}&take=${pullFoldersLimit}`, {
                    cursor: session?.sync_cursor ?? 0,
                });

                if (folders.length == 0) {
                    pullFolders = false;
                }
                else {
                    for (const folder of folders) {
                        await pullFolder(db, folder, idDevice);
                    }

                    foldersLength += folders.length;
                }
            }
        }
        catch (e) {
            pullFolders = false;
            errorOccurred = true;
        }

        foldersLength > 0 && emitter.emit(FOLDERS_CHANGED);

        //  Tasks 

        let tasksLength = 0;
        let pullTasks = true;
        const pullTasksLimit = 10;

        try {
            while (pullTasks) {
                const { data: tasks } = await api.post<(SyncQueueType & {
                    idUser: string;
                    cursor: number;
                    task: (TaskType & {
                        folder: FolderType;
                    }) | null,
                })[]>(`/task/pull?skip=${tasksLength}&take=${pullTasksLimit}`, {
                    cursor: session?.sync_cursor ?? 0,
                });

                if (tasks.length == 0) {
                    pullTasks = false;
                }
                else {
                    for (const task of tasks) {
                        await pullTask(db, task, idDevice);
                    }

                    tasksLength += tasks.length;
                }
            }
        }
        catch (e) {
            pullTasks = false;
            errorOccurred = true;
        }

        // Cursor

        const data: { sync_cursor: number } | null = await db.getFirstAsync(`
            SELECT sync_cursor
                FROM session
                WHERE id_device = ?
                AND id_user = ?
            `,
            [
                idDevice,
                auth.user.id,
            ]
        );

        if (data) {
            await api.patch("/session/update-cursor", {
                cursor: data.sync_cursor,
            });
        }

        if (tasksLength > 0) {
            emitter.emit(TASKS_CHANGED);
            emitter.emit(EVENTS_CHANGED);
            emitter.emit(FOLDERS_CHANGED);
        }

        await rescheduleTaskNotifications(db, auth.user.id);

        if (errorOccurred) {
            return "error";
        }
        return "success";
    }
    catch (e) {
        return "error";
    }
}

export async function pushData(auth: AuthType, db: SQLite.SQLiteDatabase): Promise<"error" | "success"> {
    try {

        // Setting

        const setting: SQLiteSettingType | null = await db.getFirstAsync(`
            SELECT s.* 
            FROM setting s
            JOIN user u
            ON u.id_setting = s.id_setting
            WHERE u.id_user = ? 
            `,
            [
                auth.user.id,
            ]
        );

        let errorOccurred = false;

        // Setting

        const pushSettingResult = await pushSetting(setting);

        if (pushSettingResult == "error") {
            errorOccurred = true;
        }

        if (!Boolean(setting?.auto_sync)) {
            return "success";
        }

        //  Folders 

        const pushFoldersResult = await pushFolders(db, auth);

        if (pushFoldersResult == "error") {
            errorOccurred = true;
        }
        else {
            await db.runAsync(`
                DELETE FROM sync_queue
                WHERE id_user = ?
                AND entity_table = ?
                `,
                [
                    auth.user.id,
                    SyncTable.FOLDER,
                ]
            );
        }

        //  Tasks 

        const pushTasksResult = await pushTasks(db, auth);

        if (pushTasksResult == "error") {
            errorOccurred = true;
        }
        else {
            await db.runAsync(`
                DELETE FROM sync_queue
                WHERE id_user = ?
                AND entity_table = ?
                `,
                [
                    auth.user.id,
                    SyncTable.TASK,
                ]
            );
        }

        if (errorOccurred) {
            return "error";
        }

        return "success";
    }
    catch (e) {
        return "error";
    }
}

export async function pullPush(auth: AuthType, db: SQLite.SQLiteDatabase, setting: Omit<SettingType, "notificationSound">): Promise<"error" | "success"> {
    try {

        // Pull setting

        async function pull(): Promise<"error" | "success"> {
            try {
                await pullSetting(db, setting, auth.user.id);

                return "success";
            }
            catch {
                return "error";
            }
        }

        // Push setting

        async function push(): Promise<"error" | "success"> {
            try {
                const currentSetting: SQLiteSettingType | null = await db.getFirstAsync(`
                    SELECT s.* 
                    FROM setting s
                    JOIN user u
                    ON u.id_setting = s.id_setting
                    WHERE u.id_user = ? 
                    `,
                    [
                        auth.user.id,
                    ]
                );

                await pushSetting(currentSetting);

                return "success";
            }
            catch {
                return "error";
            }
        }

        let result: "error" | "success" = "success";

        const syncData = await db.getAllAsync(`
            SELECT * 
            FROM sync_queue 
            WHERE entity_table = ?
            `,
            [
                SyncTable.SETTING,
            ]
        );

        if (syncData.length > 0) {
            result = await push();
        }
        else {
            result = await pull();
        }

        if (result == "success") {
            await db.runAsync(`
                DELETE FROM sync_queue
                WHERE id_user = ?
                AND entity_table = ?
                `,
                [
                    auth.user.id,
                    SyncTable.SETTING,
                ]
            );
        }

        return result;
    }
    catch (e) {
        return "error";
    }
}