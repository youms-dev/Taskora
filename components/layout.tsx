"use client";

import i18n from "@/lib/i18n";
import { Inter } from "next/font/google";
import { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";

interface Props {
    children: ReactNode;
}

const inter = Inter({
    variable: "--font-inter",
    subsets: ["latin"],
});

export const Layout = ({ children }: Props) => {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={`${inter.variable} min-h-dvh antialiased`}
        >
            <body className="transition-default w-dvw min-h-dvh flex flex-col items-center dark:bg-black bg-white dark:*:text-white/80 *:text-black/80 *:selection:bg-emerald-500 selection:text-black *:selection:font-bold overflow-x-hidden">
                <I18nextProvider i18n={i18n}>
                    {children}
                </I18nextProvider>
            </body>
        </html>
    );
}