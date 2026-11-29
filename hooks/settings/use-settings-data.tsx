import { LANGUAGE_STORAGE } from "@/constants/async-storage";
import { REFRESH_SETTING } from "@/constants/emitters";
import { api } from "@/lib/axios";
import { emitter } from "@/lib/event-emitter";
import { SettingType } from "@/types/database/setting";
import { useAsyncStorage } from "@react-native-async-storage/async-storage";
import { useLocales } from "expo-localization";
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth-provider";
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
    const { getSetting, setSetting: editSetting } = useSettings();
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
        catch (e) {
            console.log(e);
        }
        finally {
            setLoading(false);
        }
    }, [user]);

    const handleUpdateSetting = useCallback(async (entry: Required<SettingType>) => {
        const prev = setting;

        setSetting(entry);

        if (loadingRef.current) return;

        try {
            setLoading(true);

            if (prev?._2FA != entry._2FA) {
                loadingRef.current = true;

                const { data } = await api.patch("/setting/toggle-2fa");

                await editSetting({
                    ...entry,
                    _2FA: data,
                });
            }
            else {
                await editSetting(entry);
            }

            handleGetSetting();
        }
        catch (e) {
            setToast(t("error"));
            setSetting(prev);
        }
        finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [setting, i18n.language]);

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