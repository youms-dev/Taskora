import { BACKGROUND_TASK_MANAGEMENT, NOTIFICATION_BACKGROUND_MANAGEMENT } from "@/config/task-manager";
import { EVENTS_CHANGED, LOCK, TASKS_CHANGED, UNLOCK } from "@/constants/emitters";
import { DELETE_CATEGORY, EVENT_REMINDER_CATEGORY, MARK_DONE_CATEGORY, REMINDER_CHANNEL, SNOOZE_CATEGORY, SYNC_CHANNEL, TASK_REMINDER_CATEGORY } from "@/constants/notifications";
import { useAuth } from "@/hooks/auth-provider";
import { useTasks } from "@/hooks/database/use-tasks";
import { useLocalAuth } from "@/hooks/local-auth/use-local-auth";
import { SettingsProvider } from "@/hooks/settings/use-settings-data";
import { UpdatesProvider } from "@/hooks/use-updates";
import { emitter } from "@/lib/event-emitter";
import * as BackgroundTask from "expo-background-task";
import * as Notification from "expo-notifications";
import { Stack, usePathname, useRouter } from "expo-router";
import * as TaskManager from "expo-task-manager";
import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AppState, Platform } from "react-native";

const CONFIG: Notification.NotificationChannelInput = {
    name: "",
    importance: Notification.AndroidImportance.HIGH,
    enableVibrate: true,
    showBadge: true,
};

export default function ProtectedLayout() {
    const { t, i18n } = useTranslation();
    const { updateTaskNotificationId, deleteTasks, markTasksDone } = useTasks();
    const router = useRouter();
    const { localAuth } = useLocalAuth();
    const pathname = usePathname();
    const locked = useRef<boolean>(false);
    const { auth } = useAuth();

    const setupNotifications = useCallback(async () => {
        await Notification.setNotificationCategoryAsync(TASK_REMINDER_CATEGORY, [
            {
                identifier: MARK_DONE_CATEGORY,
                buttonTitle: t("layout_(protected)_mark_done"),
                options: {
                    opensAppToForeground: Platform.OS == "android" != true,
                },
            },
            {
                identifier: DELETE_CATEGORY,
                buttonTitle: t("layout_(protected)_delete"),
                options: {
                    opensAppToForeground: Platform.OS == "android" != true,
                    isDestructive: true,
                },
            },
        ]);

        await Notification.setNotificationCategoryAsync(EVENT_REMINDER_CATEGORY, [
            {
                identifier: SNOOZE_CATEGORY,
                buttonTitle: t("layout_(protected)_snooze"),
                options: {
                    opensAppToForeground: Platform.OS == "android" != true,
                },
            },
            {
                identifier: DELETE_CATEGORY,
                buttonTitle: t("layout_(protected)_delete"),
                options: {
                    opensAppToForeground: Platform.OS == "android" != true,
                    isDestructive: true,
                },
            },
        ]);

        Notification.setNotificationHandler({
            handleNotification: async () => ({
                shouldPlaySound: true,
                shouldSetBadge: true,
                shouldShowBanner: true,
                shouldShowList: true,
                priority: Notification.AndroidNotificationPriority.HIGH,
            }),
        });

        await Notification.setNotificationChannelAsync(`${REMINDER_CHANNEL}sound01`, {
            ...CONFIG,
            name: "reminder_sound_1",
            sound: "sound01.wav",
        });
        await Notification.setNotificationChannelAsync(`${REMINDER_CHANNEL}sound02`, {
            ...CONFIG,
            name: "reminder_sound_2",
            sound: "sound02.wav",
        });
        await Notification.setNotificationChannelAsync(`${REMINDER_CHANNEL}sound03`, {
            ...CONFIG,
            name: "reminder_sound_3",
            sound: "sound03.wav",
        });
        await Notification.setNotificationChannelAsync(`${REMINDER_CHANNEL}sound04`, {
            ...CONFIG,
            name: "reminder_sound_4",
            sound: "sound04.wav",
        });
        await Notification.setNotificationChannelAsync(SYNC_CHANNEL, {
            name: "sync_channel",
            importance: Notification.AndroidImportance.HIGH,
            enableLights: false,
            sound: null,
            enableVibrate: false,
            showBadge: false,
        });
    }, [i18n.language]);

    useEffect(() => {
        setupNotifications();
    }, [setupNotifications]);

    const onNotificationResponseReceived = useCallback(async (response: Notification.NotificationResponse) => {
        if (!auth) return;
        const notificationId = response.notification.request.identifier;
        const notification = response.notification.request;
        const action = response.actionIdentifier;
        const taskId = response.notification.request.content.data?.taskId ?? null;
        const taskType = notification.content.data?.taskType ?? null;

        await Notification.dismissNotificationAsync(notificationId);

        if (taskId && typeof taskId == "string" && taskId.trim().length > 0 && taskType && typeof taskType == "string" && (taskType == "task" || taskType == "event")) {
            if (action == SNOOZE_CATEGORY && taskType == "event") {
                const notificationId = await Notification.scheduleNotificationAsync({
                    content: {
                        title: notification.content.title,
                        subtitle: notification.content.subtitle,
                        body: notification.content.body,
                        sound: notification.content.sound ?? "sound02.wav",
                        categoryIdentifier: notification.content.categoryIdentifier ?? "reminder",
                        data: {
                            taskId,
                            taskType,
                        }
                    },
                    trigger: {
                        type: Notification.SchedulableTriggerInputTypes.TIME_INTERVAL,
                        channelId: (notification.trigger as Notification.NotificationTriggerInput)?.channelId ?? "reminder_sound02",
                        seconds: 60 * 5,
                    },
                });

                await updateTaskNotificationId(taskId, notificationId, taskType);
            }
            else if (action == MARK_DONE_CATEGORY && taskType == "task") {
                await markTasksDone(auth.user.id, [taskId]);
                emitter.emit(TASKS_CHANGED);
            }
            else if (action == DELETE_CATEGORY) {
                await deleteTasks(auth.user.id, [taskId]);
                if (taskType == "task") emitter.emit(TASKS_CHANGED);
                else emitter.emit(EVENTS_CHANGED);
            }
            else {
                router.navigate({
                    pathname: "/(protected)/(task)/[id]",
                    params: {
                        id: taskId,
                    },
                });
            }
        }
    }, [auth]);

    const handleLastNotification = useCallback(async () => {
        const response = Notification.getLastNotificationResponse();

        if (response) {
            onNotificationResponseReceived(response);
        }
    }, []);

    useEffect(() => {
        const { remove } = Notification.addNotificationResponseReceivedListener(async (response) => {
            onNotificationResponseReceived(response);
        });

        handleLastNotification();

        return () => remove();
    }, []);

    const handleRegisterTasks = useCallback(async () => {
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
    }, []);

    useEffect(() => {
        handleRegisterTasks();
    }, []);

    const onLock = useCallback(async () => {
        router.push({
            pathname: "/(protected)/lock-screen",
        });
    }, []);

    const onUnlock = useCallback(async () => {
        locked.current = true;
        if (router.canGoBack()) {
            router.back();
            return;
        }
        router.navigate({
            pathname: "/(protected)/(tabs)",
        });
    }, []);

    useEffect(() => {
        if (localAuth?.enabled && pathname != "/lock-screen" && !locked.current) {
            onLock();
        }

        const { remove } = AppState.addEventListener("change", (state) => {
            if (localAuth?.enabled && state != "active" && state != "inactive" && pathname != "/lock-screen") {
                locked.current = true;
                onLock();
            }
        });

        emitter.addListener(LOCK, onLock);
        emitter.addListener(UNLOCK, onUnlock);

        return () => {
            remove();
            emitter.removeListener(LOCK, onLock);
            emitter.removeListener(UNLOCK, onUnlock);
        }
    }, [localAuth, pathname]);

    return (
        <UpdatesProvider>
            <SettingsProvider>
                <Stack screenOptions={{
                    headerShown: false,
                }}>
                    <Stack.Screen name="(tabs)" />

                    <Stack.Screen name="(folders)" />

                    <Stack.Screen name="(task)" />

                    <Stack.Screen name="(user)" />

                    <Stack.Screen
                        name="sounds"
                        options={{
                            animation: "fade_from_bottom",
                        }}
                    />

                    <Stack.Screen name="sync-data" />

                    <Stack.Screen name="(local-auth)" />

                    <Stack.Screen
                        name="lock-screen"
                        options={{
                            animation: "fade",
                        }}
                    />
                </Stack>
            </SettingsProvider>
        </UpdatesProvider>
    );
}