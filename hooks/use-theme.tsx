"use client";

import { THEME_STORAGE } from "@/constants/lcoal-storage";
import { usePathname } from "next/navigation";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

type ThemeType = "light" | "dark";

const Context = createContext<{
    theme: ThemeType;
    target: ThemeType | "system";
    setTheme: (value: ThemeType | "system") => void;
}>({
    theme: "dark",
    target: "system",
    setTheme: () => { }
});

interface Props {
    children: ReactNode;
}

export const ThemeProvider = ({ children }: Props) => {
    const [theme, setTheme] = useState<ThemeType>("dark");
    const [target, setTarget] = useState<ThemeType | "system">("system");
    const pathname = usePathname();

    const changeTheme = (value: typeof target) => {
        const html = document.querySelector("html") as HTMLElement;

        if (value == "system") {
            getThemeSystem();
        }
        else if (value == "dark") {
            setTheme("dark");
            setTarget("dark");
            if (html) {
                html.classList.add("dark");
                html.classList.remove("light");
            }
        }
        else {
            setTheme("light");
            setTarget("light");
            if (html) {
                html.classList.remove("dark");
            }
        }

        if (value !== "system") localStorage.setItem(THEME_STORAGE, value);
    }

    const getThemeSystem = () => {
        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        const html = document.querySelector("html") as HTMLElement;
        const data = localStorage.getItem(THEME_STORAGE);

        if (mediaQuery.matches) {
            setTheme("dark");
            setTarget("system");
            if (html) {
                html.classList.add("dark");
                html.classList.remove("light");
            }
        } else {
            setTheme("light");
            setTarget("system");
            if (html) {
                html.classList.remove("dark");
            }
        }

        if (data) localStorage.removeItem(THEME_STORAGE);
    }

    useEffect(() => {
        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        const themeSaved = localStorage.getItem(THEME_STORAGE);

        const onChange = () => {
            if (!themeSaved) getThemeSystem();
        }

        if (!themeSaved) getThemeSystem();
        else changeTheme(themeSaved as ThemeType);

        mediaQuery.addEventListener("change", onChange);

        return () => mediaQuery.removeEventListener("change", onChange);
    }, [pathname]);

    return (
        <Context.Provider value={{
            theme,
            target,
            setTheme: changeTheme,
        }}>
            {children}
        </Context.Provider>
    );
}

export const useTheme = () => useContext(Context);