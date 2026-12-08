import { SplashScreen as SplashScreenComponent } from "@/components/spash-screen";
import { DATABASE_NAME, migrateDatabase } from "@/config/sql";
import { ATTEMPTS_STORAGE, LANGUAGE_STORAGE } from "@/constants/async-storage";
import { LOCK, LOGOUT, PULL_DATA, REFRESH_AUTH, REFRESH_SETTING, UNLOCK } from "@/constants/emitters";
import { AUTH_STORE, DEVICE_STORE, LOCAL_AUTH_ATTEMPTS_STORE, LOCAL_AUTH_STORE } from "@/constants/secure-store";
import { AuthProvider } from "@/hooks/auth-provider";
import { DatabaseProvider } from "@/hooks/database/use-database";
import { LocalAuthProvider } from "@/hooks/local-auth/use-local-auth";
import { ThemeProvider } from "@/hooks/use-theme";
import { ToastProvider } from "@/hooks/use-toast";
import { api } from "@/lib/axios";
import { emitter } from "@/lib/event-emitter";
import { AuthType, LocalAuthType } from "@/types/auth";
import { useAsyncStorage } from "@react-native-async-storage/async-storage";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { useLocales } from "expo-localization";
import { Stack, usePathname, useRouter } from "expo-router";
import * as ScreenCapture from "expo-screen-capture";
import * as SecureStore from "expo-secure-store";
import * as SplashScreen from "expo-splash-screen";
import { openDatabaseAsync, SQLiteDatabase } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, Pressable, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { pullData } from "../config/task-manager";
import "../lib/i18n";
import "./global.css";
import { Button } from "@/components/button";

SplashScreen.setOptions({
    fade: true,
});
SplashScreen.preventAutoHideAsync();

GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_IOS_CLIENT_ID,
});

const DatabaseErrorScreen = memo(({ onRetry }: { onRetry: () => void; }) => {
    const { t } = useTranslation();
    const { colorScheme } = useColorScheme();

    return (
        <View className="w-screen h-screen flex justify-center items-center gap-8 px-8 dark:bg-white/5 bg-white">
            <StatusBar style={colorScheme == "dark" ? "light" : "dark"} />

            <Text className="text-2xl text-center dark:text-white/80 text-black/80">
                {t("sqlite_error")}
            </Text>

            <Button
                width={200}
                height={50}
                scale={.95}
                onPress={onRetry}
                className="px-8 py-3 rounded-2xl bg-emerald-500"
            >
                <Text className="text-2xl font-bold text-black">
                    {t("db_error_retry")}
                </Text>
            </Button>
        </View>
    );
});

export default function Layout() {
    const [loading, setLoading] = useState<boolean>(false);
    const [auth, setAuth] = useState<AuthType | null>(null);
    const { colorScheme } = useColorScheme();
    const [locales] = useLocales();
    const { i18n } = useTranslation();
    const [db, setDb] = useState<SQLiteDatabase | null>(null);
    const [dbError, setDbError] = useState<boolean>(false);
    const authRef = useRef<typeof auth>(null);
    const locked = useRef<boolean>(false);
    const pathname = usePathname();
    const [localAuth, setLocalAuth] = useState<LocalAuthType | null>(null);
    const router = useRouter();

    const getLanguage = useCallback(async () => {
        const { getItem } = useAsyncStorage(LANGUAGE_STORAGE);
        const value = await getItem();
        const lng = locales.languageTag.trim().split("-").shift()?.toLowerCase() ?? "en";

        if (value) i18n.changeLanguage(value.toLowerCase());
        else i18n.changeLanguage(lng);
    }, []);

    useEffect(() => {
        getLanguage();

        emitter.addListener(REFRESH_SETTING, getLanguage);

        return () => {
            emitter.removeListener(REFRESH_SETTING, getLanguage);
        }
    }, []);

    const openDatabase = useCallback(async () => {
        if (db) return;

        setDbError(false);

        const open = async () => {
            // Connexion unique et partagée pour toute la durée de vie du runtime :
            // multiplier les connexions sur le même fichier corrompt le handle natif
            // (`NativeDatabase.prepareAsync` / NullPointerException), surtout après un reload OTA.
            const database = await openDatabaseAsync(DATABASE_NAME);

            await migrateDatabase(database);
            setDb(database);
        };

        try {
            await open();
        }
        catch (e) {
            console.error("[database] ouverture ou migration impossible :", e);

            try {
                await open();
            }
            catch (e) {
                console.error("[database] seconde tentative échouée :", e);
                setDbError(true);
            }
        }
        finally {
            await SplashScreen.hideAsync();
        }
    }, [db]);

    useEffect(() => {
        openDatabase();
    }, [openDatabase]);

    const deleteAttempts = useCallback(async () => {
        const { removeItem } = useAsyncStorage(ATTEMPTS_STORAGE);

        await removeItem();
    }, []);

    useEffect(() => {
        authRef.current = auth;
    }, [auth]);

    useEffect(() => {
        deleteAttempts();
    }, []);

    const handleGetAuth = useCallback(async () => {
        try {
            !authRef.current && setLoading(true);

            const authData = await Promise.race([
                SecureStore.getItemAsync(AUTH_STORE),
                new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)),
            ]);

            let authFormatted: AuthType | null = null;

            if (authData) {
                authFormatted = JSON.parse(authData) as AuthType;
                setAuth(authFormatted);
            }
            else {
                setAuth(null);
            }
        }
        catch { }
        finally {
            setLoading(false);
        }
    }, []);

    const handleLogout = useCallback(async () => {
        if (!authRef.current) return;
        const currentAuth = authRef.current;

        setAuth(null);
        setLocalAuth(null);

        await SecureStore.deleteItemAsync(AUTH_STORE);
        await SecureStore.deleteItemAsync(LOCAL_AUTH_STORE);
        await SecureStore.deleteItemAsync(LOCAL_AUTH_ATTEMPTS_STORE);

        await deleteAttempts();

        await ScreenCapture.allowScreenCaptureAsync();

        try {
            const idDevice = await SecureStore.getItemAsync(DEVICE_STORE);

            await api.post("/auth/logout", {
                idDevice,
                idUser: currentAuth.user.id,
            });
        }
        catch { }
    }, []);

    useEffect(() => {
        handleGetAuth();
    }, []);

    useEffect(() => {
        emitter.addListener(REFRESH_AUTH, handleGetAuth);
        emitter.addListener(LOGOUT, handleLogout);

        return () => {
            emitter.removeListener(REFRESH_AUTH, handleGetAuth);
            emitter.removeListener(LOGOUT, handleLogout);
        }
    }, []);

    useEffect(() => {
        const onPull = async () => {
            const authData = await SecureStore.getItemAsync(AUTH_STORE);
            let authFormatted: AuthType | null = null;

            if (authData) {
                authFormatted = JSON.parse(authData) as AuthType;
            }

            if (!db || !authFormatted) return;

            await pullData(authFormatted, db, true);
        }

        emitter.addListener(PULL_DATA, onPull);

        return () => {
            emitter.removeListener(PULL_DATA, onPull);
        }
    }, [db]);

    const onLock = useCallback(async () => {
        router.push({
            pathname: "/lock-screen",
        }, {
            withAnchor: true,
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

    const getLocalAuth = useCallback(async () => {
        const data = await SecureStore.getItemAsync(LOCAL_AUTH_STORE);

        if (data) {
            const dataParsed = JSON.parse(data) as LocalAuthType;

            if ("enabled" in dataParsed && "code" in dataParsed && "systemAuth" in dataParsed) {
                setLocalAuth(dataParsed);
            }
            else {
                setLocalAuth(null);
            }
        }
        else {
            setLocalAuth(null);
        }
    }, []);

    useEffect(() => {
        if (localAuth?.enabled && pathname != "/lock-screen" && !locked.current) {
            onLock();
        }

        const { remove } = AppState.addEventListener("change", (state) => {
            if (
                localAuth?.enabled
                &&
                state != "active"
                &&
                state != "inactive"
                &&
                pathname != "/lock-screen"
            ) {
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

    useEffect(() => {
        getLocalAuth();
    }, []);

    if (dbError) return (
        <DatabaseErrorScreen onRetry={openDatabase} />
    )

    if (!db || loading) return (
        <SplashScreenComponent />
    )

    return (
        <SafeAreaProvider>
            <KeyboardProvider>
                <ThemeProvider>
                    <DatabaseProvider db={db}>
                        <LocalAuthProvider
                            localAuth={localAuth}
                            refresh={getLocalAuth}
                        >
                            <GestureHandlerRootView style={{
                                flex: 1,
                                backgroundColor: colorScheme == "dark" ? "black" : "white"
                            }}>
                                <ToastProvider>
                                    <AuthProvider>
                                        <Stack screenOptions={{
                                            headerShown: false,
                                            animation: "fade",
                                            contentStyle: {
                                                backgroundColor: colorScheme == "dark" ? "black" : "rgba(0, 0, 0, .05)"
                                            }
                                        }}>
                                            <Stack.Protected guard={!auth}>
                                                <Stack.Screen name="index" />

                                                <Stack.Screen
                                                    name="register"
                                                    options={{
                                                        animation: "fade_from_bottom"
                                                    }}
                                                />

                                                <Stack.Screen
                                                    name="onboarding"
                                                    options={{
                                                        animation: "fade",
                                                    }}
                                                />
                                            </Stack.Protected>

                                            <Stack.Protected guard={!!auth}>
                                                <Stack.Screen
                                                    name="(protected)"
                                                    options={{
                                                        animation: "fade",
                                                    }}
                                                />
                                            </Stack.Protected>

                                            <Stack.Screen name="reset-password" />

                                            <Stack.Screen
                                                name="lock-screen"
                                                options={{
                                                    animation: "fade",
                                                }}
                                            />
                                        </Stack>
                                    </AuthProvider>
                                </ToastProvider>
                            </GestureHandlerRootView>
                        </LocalAuthProvider>
                    </DatabaseProvider>
                </ThemeProvider>
            </KeyboardProvider>
        </SafeAreaProvider>
    )
}