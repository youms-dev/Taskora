import { COLORS } from "@/constants/colors";
import { EVENTS_CHANGED, UNTOUCHABLE_NAVBAR } from "@/constants/emitters";
import { ICON_TYPE } from "@/constants/icons";
import { useAuth } from "@/hooks/auth-provider";
import { useTasks } from "@/hooks/database/use-tasks";
import { emitter } from "@/lib/event-emitter";
import { TaskType } from "@/types/database/task";
import clsx from "clsx";
import { eachDayOfInterval, endOfMonth, endOfWeek, format, isToday, startOfMonth, startOfWeek } from "date-fns";
import { useRouter } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, GestureResponderEvent, Pressable, Text, View } from "react-native";
import { SharedValue, useAnimatedReaction, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Icon } from "../icon";
import { TextAnimated } from "../text-animated";
import { useDatabase } from "@/hooks/database/use-database";

const generateMonthDays = (month: Date, lang: "en" | 'fr' = "en"): Date[] => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: lang == "en" ? 0 : 1 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: lang == "en" ? 0 : 1 });

    return eachDayOfInterval({ start, end });
};

interface Props {
    active?: boolean;
    month: Date;
    width: number;
    height: number;
    setTargetDate: (entry: Date | null) => void;
    refreshing: SharedValue<boolean>;
};

export const CalendarDay = memo(({ active, month, width, height, setTargetDate, refreshing }: Props) => {
    const { i18n } = useTranslation();
    const days = useMemo(() => generateMonthDays(month, i18n.language == "en" || i18n.language == "fr" ? i18n.language : "en"), [i18n.language, month]);
    const dayWidth = useMemo(() => (width / 7) - 3, [width]);
    const loading = useRef<boolean>(false);
    const { db } = useDatabase();
    const { getTasksByDate } = useTasks(db);
    const [events, setEvents] = useState<Map<string, TaskType[]>>(new Map());
    const timeout = useRef<ReturnType<typeof setTimeout>>(0);
    const daysGap = 5;
    const router = useRouter();
    const eventHeight = 30;
    const isActive = useSharedValue<boolean>(false);
    const tasksLoaded = useRef<boolean>(false);
    const { user } = useAuth();

    const daysHeight = useMemo(() => {
        return (height / (days.length / 7)) - daysGap * 2;
    }, [height, days.length]);

    const eventsContainerHeight = useMemo(() => {
        return (daysHeight * .8);
    }, [daysHeight]);

    const prevEventsContainerHeight = useRef<number>(eventsContainerHeight);

    const onPress = useCallback((e: GestureResponderEvent, day: Date, data: TaskType[]) => {
        if (data.length > 0) {
            setTargetDate(day);
            emitter.emit(UNTOUCHABLE_NAVBAR);
        }
        else {
            router.navigate({
                pathname: "/(protected)/(task)/create",
                params: {
                    target: "event",
                    date: String(day),
                    action: "create",
                },
            });
        }
    }, []);

    const renderItem = useCallback(({ item: day }: { item: Date }) => {
        const today = isToday(day);
        const isNotPartOfThisMonth = day.getMonth() != month.getMonth();

        const data = events.get(format(day, "dd MMMM yyyy")) ?? [];

        return (
            <Pressable
                onPress={(e) => onPress(e, day, data)}
                style={{
                    width: dayWidth,
                    height: daysHeight,
                }}
                className={clsx(
                    "flex items-center gap-1 py-2 overflow-hidden rounded-xl border",
                    data.length > 0 && !isNotPartOfThisMonth ? "dark:bg-white/10 bg-white dark:border-white/10 border-black/10" : "dark:bg-white/5 bg-white/40 dark:border-white/5 border-black/5",
                )}
            >
                <View className="w-full h-[25px] flex items-center">
                    <Text className={clsx(
                        today && "font-bold tracking-widest text-emerald-500",
                        day.getDay() == 0 && !today && "dark:text-red-500/50 text-red-500/70",
                        !today && day.getDay() > 0 && "dark:text-white/80 text-black/90",
                        isNotPartOfThisMonth && "opacity-40",
                    )}>
                        {day.getDate()}
                    </Text>
                </View>

                <View
                    style={{
                        height: eventsContainerHeight,
                    }}
                    className="w-full flex items-center gap-1"
                >
                    {
                        data.length > 0 && data.map(task => {
                            let iconData: ICON_TYPE | null = null;

                            if (task.icon) {
                                const data = JSON.parse(task.icon);

                                if (data.name && data.packageName) {
                                    iconData = data;
                                }
                            }

                            return (
                                <View
                                    key={task.idTask}
                                    style={{
                                        height: eventHeight,
                                    }}
                                    className={clsx(
                                        "w-full flex flex-row gap-1 overflow-hidden",
                                        isNotPartOfThisMonth && "opacity-60",
                                    )}
                                >
                                    <View className={clsx(
                                        "w-full h-full flex justify-center border-l-2 border-emerald-500 px-2",
                                        iconData && "items-center",
                                    )}>
                                        {
                                            iconData ?
                                                (
                                                    <View className="size-[30px] dark:bg-black bg-white rounded-full">
                                                        <View className="size-full flex justify-center items-center dark:bg-black bg-black/5 rounded-full border-2 dark:border-white/5 border-black/5">
                                                            <Icon
                                                                library={iconData.packageName}
                                                                name={iconData.name}
                                                                size={15}
                                                                color={COLORS.emerald[500]}
                                                            />
                                                        </View>
                                                    </View>
                                                )
                                                :
                                                (
                                                    <TextAnimated
                                                        numberOfLines={2}
                                                        ellipsizeMode="clip"
                                                        className="text-sm leading-[14px] opacity-90 tracking-widest"
                                                    >
                                                        {task.title ?? (task.content ?? "")}
                                                    </TextAnimated>
                                                )
                                        }
                                    </View>
                                </View>
                            )
                        })
                    }
                </View>
            </Pressable>
        );
    }, [events, dayWidth, daysHeight, eventsContainerHeight, onPress]);

    const handleGetEvents = useCallback(async (refresh: boolean = false) => {
        if (
            (
                !refresh
                &&
                (
                    loading.current ||
                    (
                        tasksLoaded.current &&
                        eventsContainerHeight === prevEventsContainerHeight.current
                    )
                )
            )
            ||
            !user
        ) {
            return;
        }

        timeout.current && clearTimeout(timeout.current);

        timeout.current = setTimeout(async () => {
            loading.current = true;
            try {
                const tab: [string, TaskType[]][] = [];
                await Promise.all(days.map(async (day) => {
                    const data = await getTasksByDate(user.idUser, day, Math.floor(eventsContainerHeight / eventHeight), 0) as TaskType[];

                    if (data.length > 0) {
                        tab.push([format(day, "dd MMMM yyyy"), data]);
                    }
                }));

                setEvents(new Map(tab));

                if (tab.length > 0) {
                    tasksLoaded.current = true;
                }

                loading.current = false;
                refreshing.value = false;
            }
            catch (e) {
                loading.current = false;
                refreshing.value = false;
            }
        }, 100);
    }, [month, eventsContainerHeight, user]);

    useEffect(() => {
        isActive.value = !!active;
        if (active) {
            handleGetEvents();
        }
        else {
            if (timeout.current) {
                clearTimeout(timeout.current);
                loading.current = false;
            }
        }
    }, [active, eventsContainerHeight, handleGetEvents]);

    const getItemLayout = useCallback((_data: unknown, index: number) => ({
        length: (dayWidth + daysGap),
        offset: (dayWidth + daysGap) * index,
        index,
    }), [dayWidth]);

    useEffect(() => {
        const onChange = () => handleGetEvents(true);

        emitter.addListener(EVENTS_CHANGED, onChange);

        return () => {
            emitter.removeListener(EVENTS_CHANGED, onChange);
        }
    }, [handleGetEvents]);

    useAnimatedReaction(
        () => refreshing.value,
        (next, prev) => {
            if (next && next != prev && isActive.value) {
                scheduleOnRN(handleGetEvents, true);
            }
        }
    );

    return (
        <View
            style={{
                width,
            }}
            className="h-full"
        >
            <FlatList
                numColumns={7}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
                data={days}
                keyExtractor={(day, i) => (day.toString() + i)}
                renderItem={renderItem}
                getItemLayout={getItemLayout}
                updateCellsBatchingPeriod={0}
                maxToRenderPerBatch={31}
                initialNumToRender={31}
                className="w-full h-full"
                contentContainerStyle={{
                    gap: daysGap,
                }}
                contentContainerClassName="flex items-center"
            />
        </View>
    );
});