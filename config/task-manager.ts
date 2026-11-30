import { LANGUAGE_STORAGE } from "@/constants/async-storage";
import { FOLDERS_CHANGED, TASKS_CHANGED } from "@/constants/emitters";
import { DELETE_CATEGORY, MARK_DONE_CATEGORY, SNOOZE_CATEGORY, SYNC_CHANNEL } from "@/constants/notifications";
import { AUTH_STORE, DEVICE_STORE } from "@/constants/secure-store";
import { api } from "@/lib/axios";
import { emitter } from "@/lib/event-emitter";
import { backgroundDeleteTask, backgroundMarkTaskDone, backgroundUpdateTaskNotification } from "@/services/notification";
import { pullFolder, pullSessions, pullSetting, pullTask, pullUser } from "@/services/pull";
import { AuthType } from "@/types/auth";
import { FolderType } from "@/types/database/folder";
import { SessionType, SQLiteSessionType } from "@/types/database/session";
import { SettingType } from "@/types/database/setting";
import { SyncQueueType } from "@/types/database/sync";
import { TaskType } from "@/types/database/task";
import { UserType } from "@/types/database/user";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as BackgroundTask from "expo-background-task";
import * as Notification from "expo-notifications";
import { dismissNotificationAsync, NotificationContent, NotificationTaskPayload, NotificationTriggerInput, SchedulableTriggerInputTypes, scheduleNotificationAsync } from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import * as SQLite from "expo-sqlite";
import * as TaskManager from "expo-task-manager";
import { DATABASE_NAME } from "./sql";

export const NOTIFICATION_BACKGROUND_MANAGEMENT = "notification-background-management";
export const BACKGROUND_TASK_MANAGEMENT = "background-task-management";

TaskManager.defineTask<NotificationTaskPayload>(NOTIFICATION_BACKGROUND_MANAGEMENT, async ({ data, error }) => {
    if (error || !("actionIdentifier" in data) || !("notification" in data)) {
        return;
    }

    const { actionIdentifier, notification } = data;
    const notificationId = notification.request.identifier;
    const notificationData = (notification.request.content as NotificationContent & { dataString?: string; }).dataString;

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

    await dismissNotificationAsync(notificationId);

    if (actionIdentifier === MARK_DONE_CATEGORY && taskType == "task") {
        await backgroundMarkTaskDone(taskId);
    }
    else if (actionIdentifier === SNOOZE_CATEGORY && taskType == "event") {
        const newNotificationId = await scheduleNotificationAsync({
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
                type: SchedulableTriggerInputTypes.TIME_INTERVAL,
                channelId: (notification.request.trigger as NotificationTriggerInput)?.channelId ?? "reminder_sound02",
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
    console.log("\n\n\n\n");
    console.log("Background task ...");

    if (error) {
        console.log("Error background task");
        return BackgroundTask.BackgroundTaskResult.Failed;
    }

    const authData = await SecureStore.getItemAsync(AUTH_STORE);

    if (!authData) {
        console.log("No auth user found!");
        return BackgroundTask.BackgroundTaskResult.Success;
    }

    const auth: AuthType = JSON.parse(authData);

    const lng = await AsyncStorage.getItem(LANGUAGE_STORAGE) as "en" | "fr" | null;

    const syncingNotificationId = await Notification.scheduleNotificationAsync({
        content: {
            autoDismiss: false,
            sticky: true,
            priority: Notification.AndroidNotificationPriority.HIGH,
            title: lng == "fr" ? "Synchronisation des données en cours..." : "Data synchronization in progress...",
            sound: false,
        },
        trigger: {
            channelId: SYNC_CHANNEL,
        },
    });

    const db = await SQLite.openDatabaseAsync(DATABASE_NAME, {
        useNewConnection: true,
    });

    let result: "error" | "success" = await pullData(auth, db);

    console.log("\n\n\n\n");
    console.log("All done.");

    await db.closeAsync();

    await Notification.dismissNotificationAsync(syncingNotificationId);

    if (result == "error") {
        return BackgroundTask.BackgroundTaskResult.Failed;
    }
    return BackgroundTask.BackgroundTaskResult.Success;
});

export async function pullData(auth: AuthType, db: SQLite.SQLiteDatabase): Promise<"error" | "success"> {
    try {

        // User

        console.log("\n\n\n");
        console.log("Fetching user ...");
        console.log("\n\n\n");

        const { data: user } = await api.post<UserType & { setting: SettingType }>("/user");

        console.log("\n\n\n");
        console.log("User :", user);
        console.log("\n\n\n");

        console.log("\n\n");
        console.log("Saving user ...");
        console.log("\n\n");

        const { setting, ...rest } = user;

        await pullUser({ ...rest }, auth.user.id);

        console.log("\n\n");
        console.log("User saved");
        console.log("\n\n");

        // Setting

        console.log("\n\n");
        console.log("Setting :", setting);
        console.log("\n\n");

        console.log("\n\n");
        console.log("Saving setting ...");
        console.log("\n\n");

        await pullSetting(setting, auth.user.id);

        console.log("\n\n");
        console.log("Setting saved");
        console.log("\n\n");

        // Sessions

        console.log("\n\n");
        console.log("Pulling sessions ...");
        console.log("\n\n");

        const { data: sessions } = await api.post<SessionType[]>("/session/list");

        console.log("\n\n");
        const idDevice = await SecureStore.getItemAsync(DEVICE_STORE) ?? "";

        console.log("Device id :", idDevice);
        console.log("\n\n");

        console.log("\n\n");
        console.log("Sessions :", sessions);
        console.log("\n\n");

        console.log("\n\n");
        console.log("Saving sessions ...");
        console.log("\n\n");

        await pullSessions(sessions.filter(s => s.idDevice != idDevice));

        console.log("\n\n");
        console.log("Sessions saved");
        console.log("\n\n");

        if (!setting.autoSync) {
            console.log("Synchronization not allowed!");
            return "success";
        }

        const session: SQLiteSessionType | null = await db.getFirstAsync(`
            SELECT * FROM session 
            WHERE 
                id_user = ?
            AND  
                id_device = ?
            `,
            [
                auth.user.id,
                idDevice
            ]
        );

        let errorOccurred = false;

        //  Folders 

        console.log("\n\n");
        console.log("Fetching folders ...");
        console.log("\n\n");

        let foldersLength = 0;
        let pullFolders = true;
        let pullFoldersLimit = 10;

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
                    console.log("\n\n\n\n");
                    console.log("Batch :", foldersLength);
                    console.log("Folders :", folders);
                    console.log("\n\n\n\n");

                    for (const folder of folders) {
                        await pullFolder(db, folder, idDevice);
                    }
                    foldersLength += folders.length;
                }
            }
        }
        catch (e) {
            console.log("Pull folders error :", e);
            pullFolders = false;
            errorOccurred = true;
        }

        foldersLength > 0 && emitter.emit(FOLDERS_CHANGED);
        console.log("\n\n\n\n");
        console.log("Folders length :", foldersLength);
        console.log("\n\n\n\n");

        console.log("New folders :", await db.getAllAsync("SELECT * FROM folder"));

        //  Tasks 

        console.log("\n\n\n\n");
        console.log("Fetching tasks ...");
        console.log("\n\n\n\n");

        let tasksLength = 0;
        let pullTasks = true;
        let pullTasksLimit = 10;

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
                    console.log("\n\n\n\n");
                    console.log("Batch :", tasksLength);
                    console.log("Tasks :", tasks);
                    console.log("\n\n\n\n");

                    for (const task of tasks) {
                        await pullTask(db, task, idDevice);
                    }
                    tasksLength += tasks.length;
                }
            }
        }
        catch (e) {
            console.log("Pull tasks error :", e);
            pullTasks = false;
            errorOccurred = true;
        }

        if (tasksLength > 0) {
            emitter.emit(TASKS_CHANGED);
            emitter.emit(FOLDERS_CHANGED);
        }

        console.log("\n\n\n\n");
        console.log("Tasks length :", tasksLength);
        console.log("\n\n\n\n");

        console.log("New tasks :", await db.getAllAsync("SELECT * FROM task"));

        if (errorOccurred) {
            return "error";
        }
        return "success";
    }
    catch (e) {
        return "error";
    }
}