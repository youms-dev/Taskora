import { LOCAL_AUTH_STORE } from "@/constants/secure-store";
import { LocalAuthType } from "@/types/auth";
import * as ScreenCapture from "expo-screen-capture";
import * as SecureStore from "expo-secure-store";
import { createContext, ReactNode, useCallback, useContext, useEffect } from "react";

const Context = createContext<{
    localAuth: LocalAuthType | null;
    save: (value: LocalAuthType) => void;
    remove: () => void;
}>({
    localAuth: null,
    save: () => { },
    remove: () => { },
});

interface Props {
    children: ReactNode;
    localAuth: LocalAuthType | null;
    refresh: () => void;
}

export const LocalAuthProvider = ({ children, localAuth: auth, refresh: get }: Props) => {
    const save = useCallback(async (value: LocalAuthType) => {
        await SecureStore.setItemAsync(LOCAL_AUTH_STORE, JSON.stringify(value));
        get();
    }, []);

    const remove = useCallback(async () => {
        await SecureStore.deleteItemAsync(LOCAL_AUTH_STORE);
        get();
    }, []);

    useEffect(() => {
        get();
    }, []);

    useEffect(() => {
        (async () => {
            if (auth?.enabled) {
                await ScreenCapture.preventScreenCaptureAsync();
            }
            else {
                await ScreenCapture.allowScreenCaptureAsync();
            }
        })();
    }, [auth]);

    return (
        <Context.Provider value={{
            localAuth: auth,
            save,
            remove,
        }}>
            {children}
        </Context.Provider>
    );
}

export const useLocalAuth = () => useContext(Context);