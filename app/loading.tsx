import { APP_NAME } from "@/constants/app";
import Image from "next/image";

export default function Loading() {
    return (
        <div className="w-dvw h-dvh flex flex-col justify-center items-center gap-10 dark:bg-white/5 bg-black/5">
            <Image
                src="/img/logo.png"
                alt="logo"
                width={100}
                height={100}
                loading="eager"
                className="transition-default size-50"
            />

            <span className="transition-default text-2xl font-extrabold bg-clip-text text-transparent bg-linear-to-r from-emerald-500 dark:to-white/80 to-black/80 to-70%">
                {APP_NAME}
            </span>
        </div>
    );
}