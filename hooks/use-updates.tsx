import { Box } from "@/components/box";
import { APP_NAME } from "@/constants/names";
import * as Updates from "expo-updates";
import { createContext, memo, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "./use-toast";

type ContextType = {
    loading: boolean;
    status: "none" | "available" | "installed" | null;
    checkUpdates: (trigger?: "user" | null) => void;
}

const Context = createContext<ContextType>({
    loading: false,
    status: null,
    checkUpdates: () => { },
});

interface Props {
    children: ReactNode;
}

export const UpdatesProvider = memo(({ children }: Props) => {
    const { t, i18n } = useTranslation();
    const [status, setStatus] = useState<ContextType["status"]>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [active, setActive] = useState<boolean>(false);
    const { setToast } = useToast();

    const checkUpdates = useCallback(async (trigger: "user" | null = null) => {
        if (loading) return;

        try {
            setLoading(true);
            const result = await Updates.checkForUpdateAsync();

            if (result.isAvailable) {
                if (trigger) {
                    setStatus("available");
                    setActive(true);
                }

                const update = await Updates.fetchUpdateAsync();

                if (update.isNew) {
                    trigger && setStatus("installed");
                }
            }
            else if (trigger) {
                setStatus("none");
                setActive(true);
            }
        }
        catch (e) {
            trigger && setToast(t("error"), "error", 5000);
        }
        finally {
            setLoading(false);
        }
    }, [setToast, loading, i18n.language]);

    useEffect(() => {
        checkUpdates();
    }, []);

    return (
        <Context.Provider value={{
            loading,
            status,
            checkUpdates,
        }}>
            <Box
                active={active}
                message={status == "available" ?
                    t("use_updates_item_1")
                    :
                    status == "installed" ?
                        t("use_updates_item_2", { name: APP_NAME })
                        :
                        t("use_updates_item_3", { name: APP_NAME })
                }
                type={(status == "available" || status == "none") ? "alert" : "confirm"}
                cancelLabel={status == "installed" ? t("use_updates_item_4") : undefined}
                submitLabel={status == "installed" ? t("use_updates_item_5") : undefined}
                closable={false}
                onCancel={() => {
                    setActive(false);
                    setStatus(null);
                }}
                onSubmit={() => {
                    if (status == "installed") {
                        Updates.reloadAsync();
                    }
                    setActive(false);
                    setStatus(null);
                }}
            />

            {children}
        </Context.Provider>
    )
});

export const useUpdates = () => useContext(Context);