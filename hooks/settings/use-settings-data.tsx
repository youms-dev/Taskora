import { LANGUAGE_STORAGE } from "@/constants/async-storage";
import { REFRESH_SETTING } from "@/constants/emitters";
import { EVENT_REMINDER_CATEGORY, REMINDER_CHANNEL, TASK_REMINDER_CATEGORY } from "@/constants/notifications";
import { api } from "@/lib/axios";
import { emitter } from "@/lib/event-emitter";
import { NotificationSoundType, SettingType } from "@/types/database/setting";
import { SQLiteTaskType, TaskType } from "@/types/database/task";
import { useAsyncStorage } from "@react-native-async-storage/async-storage";
import { useLocales } from "expo-localization";
import * as Notification from "expo-notifications";
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth-provider";
import { useDatabase } from "../database/use-database";
import { useSettings } from "../database/use-setting";
import { useToast } from "../use-toast";

type ContextType = {
    setting: Required<SettingType> | null;
    loading: boolean;
    setSetting: (entry: Required<SettingType>) => void;
    handleGetSetting: () => void;
    changeLanguage: (value: "fr" | "en" | null) => void;
    language: "fr" | "en" | null;
}

const Context = createContext<ContextType>({
    setting: null,
    loading: false,
    setSetting: () => { },
    handleGetSetting: () => { },
    changeLanguage: () => { },
    language: null,
});

interface Props {
    children: ReactNode;
}

export const SettingsProvider = ({ children }: Props) => {
    const [setting, setSetting] = useState<Required<SettingType> | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const { db } = useDatabase();
    const { getSetting, setSetting: editSetting } = useSettings(db);
    const loadingRef = useRef<boolean>(false);
    const { user } = useAuth();
    const { setToast } = useToast();
    const { t, i18n } = useTranslation();
    const [locale] = useLocales();
    const [language, setLanguage] = useState<ContextType["language"]>(null);

    const handleGetSetting = useCallback(async () => {
        if (!user) return;
        try {
            setLoading(true);

            const data = await getSetting(user.idUser) as Required<SettingType>;

            setSetting(data);
            data.language != i18n.language && i18n.changeLanguage(data.language ?? "en");
        }
        finally {
            setLoading(false);
        }
    }, [user]);

    const setNotification = useCallback(async (entry: Pick<TaskType, "idTask" | "title" | "content" | "type">, plannedDate: Date | number, sound: string) => {
        let soundFormatted: NotificationSoundType = JSON.parse(sound);
        const type = entry.type.toLowerCase();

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
                sound: soundFormatted ? soundFormatted.fileName : "sound02.wav",
                categoryIdentifier: type == "task" ? TASK_REMINDER_CATEGORY : EVENT_REMINDER_CATEGORY,
                autoDismiss: true,
                data: {
                    taskId: entry.idTask,
                    taskType: type,
                }
            },
            trigger: {
                channelId: `${REMINDER_CHANNEL}${soundFormatted ? soundFormatted.fileName.split(".").shift()?.toLowerCase() : "sound02"}`,
                type: Notification.SchedulableTriggerInputTypes.DATE,
                date: new Date(plannedDate),
            },
        });
    }, []);

    const rescheduleTaskNotifications = useCallback(async (sound: string) => {
        if (!user || !db) return;

        try {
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

            if (!setting) return;

            for (const task of tasks) {
                const plannedDate = task.start_at - ((task.remind_before ?? 0) * 60 * 1000);

                if (plannedDate <= Date.now()) continue;

                const notificationId = await setNotification({
                    idTask: task.id_task,
                    title: task.title,
                    content: task.content,
                    type: task.type,
                }, plannedDate, sound);

                await db.runAsync(`
                    UPDATE task 
                    SET notification_id = ? 
                    WHERE id_task = ?
                    `,
                    [
                        notificationId,
                        task.id_task,
                    ]
                );

                await Notification.cancelScheduledNotificationAsync(task.notification_id);
                await Notification.dismissNotificationAsync(task.notification_id);
            }
        }
        catch { }
    }, [db, user, setNotification]);

    const handleUpdateSetting = useCallback(async (entry: Required<SettingType>) => {
        if (!setting || !db || !user) return;
        const prev = setting;

        setSetting(entry);

        if (loadingRef.current) return;

        try {
            setLoading(true);

            if (prev._2FA != entry._2FA) {
                loadingRef.current = true;

                const { data } = await api.patch("/setting/toggle-2fa");

                await editSetting(user.idUser, {
                    ...entry,
                    _2FA: data,
                });
            }
            else if (prev.notificationSound != entry.notificationSound) {
                loadingRef.current = true;

                await editSetting(user.idUser, entry);

                await rescheduleTaskNotifications(entry.notificationSound!);
            }
            else {
                await editSetting(user.idUser, entry);
            }

            handleGetSetting();
        }
        catch (e) {
            setToast(t("error"), "error");
            setSetting(prev);
        }
        finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [setting, i18n.language, db, rescheduleTaskNotifications, user]);

    const changeLanguage = useCallback(async (value: "en" | "fr" | null) => {
        if (!setting || language == value) return;

        const { setItem, removeItem } = useAsyncStorage(LANGUAGE_STORAGE);
        const lng = locale.languageTag.trim().split("-").shift()?.toLowerCase() ?? "en";

        handleUpdateSetting({
            ...setting,
            language: value,
        });

        if (value) {
            i18n.changeLanguage(value);
            await setItem(value);
            return;
        };

        i18n.changeLanguage(lng);
        await removeItem();
    }, [setting, handleUpdateSetting, language]);

    useEffect(() => {
        handleGetSetting();

        emitter.addListener(REFRESH_SETTING, handleGetSetting);

        return () => {
            emitter.removeListener(REFRESH_SETTING, handleGetSetting);
        }
    }, [handleGetSetting]);

    useEffect(() => {
        setLanguage(setting?.language ?? null);
    }, [setting]);

    return (
        <Context.Provider value={{
            setting,
            handleGetSetting,
            loading,
            setSetting: handleUpdateSetting,
            changeLanguage,
            language,
        }}>
            {children}
        </Context.Provider>
    );
}

export const useSettingsData = () => useContext(Context);