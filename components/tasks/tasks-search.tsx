import { COLORS } from "@/constants/colors";
import { SHOW_NAVBAR } from "@/constants/emitters";
import { ICON_TYPE } from "@/constants/icons";
import { useAuth } from "@/hooks/auth-provider";
import { useTasks } from "@/hooks/database/use-tasks";
import { TasksDataContext } from "@/hooks/tasks/use-tasks-data";
import { useTheme } from "@/hooks/use-theme";
import { useToast } from "@/hooks/use-toast";
import { emitter } from "@/lib/event-emitter";
import { TaskType } from "@/types/database/task";
import Entypo from "@expo/vector-icons/Entypo";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import clsx from "clsx";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, PressableProps, Text, TextInput, useWindowDimensions, View } from "react-native";
import Animated, { Easing, Extrapolation, FadeInUp, FadeOut, interpolate, useAnimatedProps, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Icon } from "../icon";
import { PressableAnimated } from "../pressable-animated";
import { Skeleton } from "../skeleton";
import { TextAnimated } from "../text-animated";
import { useDatabase } from "@/hooks/database/use-database";

interface TaskCardProps extends PressableProps {
    task: TaskType;
    height: number;
}

const TaskCard = memo(({ task, height, ...rest }: TaskCardProps) => {
    const iconData = useMemo(() => {
        if (task.icon) {
            const data = JSON.parse(task.icon) as ICON_TYPE;

            if (data.name && data.packageName) {
                return data;
            }
        }
        return null;
    }, [task]);

    const parseDate = useCallback((entry: Date | number) => {
        const date = new Date(entry);

        return String(date.getHours()).padStart(2, "0") + " : " + String(date.getMinutes()).padStart(2, "0");
    }, []);

    return (
        <Pressable
            {...rest}
            style={{
                height,
            }}
            className="w-full flex justify-center items-center rounded-2xl"
        >
            <View className="w-full h-full flex flex-row justify-between items-center rounded-2xl py-2 px-3 dark:bg-white/10 bg-white border dark:border-white/10 border-black/10">
                <View className="w-[20%] flex items-center gap-1">
                    {
                        iconData && (
                            <View className="size-[40px] dark:bg-black bg-white rounded-full">
                                <View className="size-full flex justify-center items-center dark:bg-black bg-black/5 rounded-full border-2 dark:border-white/5 border-black/5">
                                    <Icon
                                        library={iconData.packageName}
                                        name={iconData.name}
                                        size={22}
                                        color={COLORS.emerald[500]}
                                    />
                                </View>
                            </View>
                        )
                    }

                    <View className="w-full flex flex-row justify-center">
                        <TextAnimated
                            numberOfLines={1}
                            className="font-medium opacity-80"
                        >
                            {parseDate(task.startAt)}
                        </TextAnimated>
                    </View>
                </View>

                <View className="w-[78%] h-full border-l-2 border-emerald-500/50 px-3">
                    {
                        task.title && (
                            <View className={clsx(
                                "w-full",
                                task.content && "border-b dark:border-b-white/10 border-b-black/10 pb-1",
                            )}>
                                <TextAnimated
                                    numberOfLines={1}
                                    className="text-lg tracking-widest"
                                >
                                    {task.title}
                                </TextAnimated>
                            </View>
                        )
                    }

                    <View className="w-full">
                        <TextAnimated
                            numberOfLines={task.title ? 2 : 3}
                            className="text-lg dark:opacity-70 opacity-60 whitespace-pre-wrap"
                        >
                            {task.content ?? ""}
                        </TextAnimated>
                    </View>
                </View>
            </View>
        </Pressable>
    );
});

interface Props {
    context: Pick<TasksDataContext, "searchSectionActive" | "setSearchSectionActive">;
}

export const TasksSearch = memo(({ context }: Props) => {
    const { searchSectionActive, setSearchSectionActive } = context;
    const { theme } = useTheme();
    const scrollY = useSharedValue<number>(0);
    const flatListRef = useAnimatedRef<Animated.FlatList>();
    const scrollCheckPoint = 100;
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const screenWidthShared = useSharedValue<typeof screenWidth>(0);
    const themeShared = useSharedValue<typeof theme>("dark");
    const sectionActive = useSharedValue<typeof searchSectionActive>(false);
    const textInputRef = useRef<TextInput>(null);
    const [value, setValue] = useState<string>("");
    const searchTimeout = useRef<ReturnType<typeof setTimeout>>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const limit = 10;
    const { db } = useDatabase();
    const { searchTasks } = useTasks(db);
    const { } = useToast();
    const [count, setCount] = useState<number>(0);
    const [tasks, setTasks] = useState<TaskType[]>([]);
    const { t, i18n } = useTranslation();
    const taskHeight = 100;
    const tasksGap = 20;
    const textInputWidth = useSharedValue<number>(0);
    const router = useRouter();
    const screenHeightShared = useSharedValue<number>(screenHeight);
    const random = useSharedValue<number>(0);
    const closeTimeout = useRef<ReturnType<typeof setTimeout>>(null);
    const { user } = useAuth();

    const setRandomInt = () => random.value = Math.random();

    useAnimatedReaction(
        () => sectionActive.value,
        () => {
            scheduleOnRN(setRandomInt);
        }
    );

    const tasksMap = useMemo(() => {
        return (
            new Map(
                tasks.map(t => [t.idTask, t]),
            )
        );
    }, [tasks]);

    const onSearchScroll = useAnimatedScrollHandler({
        onScroll: (e) => {
            const y = e.contentOffset.y;

            scrollY.value = y;
        }
    });

    const textInputAnimation = useAnimatedStyle(() => ({
        width: interpolate(
            scrollY.value,
            [0, scrollCheckPoint],
            [screenWidthShared.value * .95, screenWidthShared.value * .8],
            Extrapolation.CLAMP,
        ),
        transform: [
            {
                translateX: interpolate(
                    scrollY.value,
                    [0, scrollCheckPoint],
                    [-((screenWidthShared.value / 2) - (textInputWidth.value / 2)), -5],
                    Extrapolation.CLAMP,
                )
            },
            {
                translateY: interpolate(
                    scrollY.value,
                    [0, scrollCheckPoint],
                    [70, 4],
                    Extrapolation.CLAMP,
                )
            }
        ],
        borderWidth: 1,
        borderColor: themeShared.value == "dark" ?
            "rgba(255,255, 255, .1)"
            :
            (scrollY.value >= scrollCheckPoint ? "rgba(0, 0, 0, .1)" : "rgba(0, 0, 0, 0)"),
        borderRadius: 30,
    }));

    const searchSectionAnimation = useAnimatedStyle(() => ({
        transform: [
            {
                translateY: sectionActive.value ? withTiming(0, {
                    duration: 200,
                    easing: Easing.inOut(Easing.quad),
                })
                    :
                    withTiming(screenHeightShared.value, {
                        duration: 500,
                        easing: Easing.inOut(Easing.quad),
                    }),
            },
            {
                rotate: sectionActive.value ?
                    withTiming("0deg", {
                        duration: 1,
                    })
                    :
                    withSequence(
                        withTiming(random.value >= .6 ? "45deg" : "-45deg", {
                            duration: 500,
                            easing: Easing.inOut(Easing.quad),
                        }),
                        withTiming("0deg", {
                            duration: 1,
                        }),
                    )
            },
        ],
        opacity: (
            sectionActive.value ?
                1
                :
                withDelay(
                    500,
                    withTiming(0, {
                        duration: 1,
                    }),
                )
        ),
        pointerEvents: sectionActive.value ? "auto" : "none",
    }));

    useEffect(() => {
        screenWidthShared.value = screenWidth;
    }, [screenWidth]);

    useEffect(() => {
        themeShared.value = theme;
    }, [theme]);

    const handleSearch = useCallback(async (value: string, pagination: boolean = false) => {
        if (!user) return;

        if (value.trim().length == 0) {
            setLoading(false);
            setCount(0);
            setTasks([]);
            return;
        }

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
            setLoading(false);
        }

        if (loading) return;
        setLoading(true);

        searchTimeout.current = setTimeout(async () => {
            try {
                const { data, count } = await searchTasks(user.idUser, value, limit, pagination ? tasksMap.size : 0, null, "task") as {
                    data: TaskType[];
                    count: number;
                };

                setCount(count);
                if (pagination) {
                    setTasks(prev => [...prev, ...data.filter((task) => !tasksMap.get(task.idTask))]);
                }
                else {
                    setTasks([...data]);
                }
                setLoading(false);
            }
            catch (e) {
                setLoading(false);
            }
        }, 100);
    }, [tasksMap, user]);

    const renderItem = useCallback(({ item: task, index }: { item: TaskType; index: number }) => (
        <Animated.View
            entering={FadeInUp
                .delay(index * 100)
                .springify()
                .stiffness(100)
                .damping(5)
                .mass(1)
            }
            exiting={FadeOut
                .duration(500)
                .easing(Easing.inOut(Easing.quad))
            }
            className="w-full"
        >
            <TaskCard
                height={taskHeight}
                task={task as TaskType}
                onPress={() => {
                    router.navigate({
                        pathname: "/(protected)/(task)/[id]",
                        params: {
                            id: task.idTask,
                        }
                    });
                    handleClose();
                }}
            />
        </Animated.View>
    ), [taskHeight]);

    const listFooterComponent = useCallback(() => {
        if (loading) {
            return (
                <View
                    style={{
                        gap: tasksGap,
                    }}
                    className="w-full flex items-center"
                >
                    {
                        Array(3).fill(0).map((_, i) => (
                            <Animated.View
                                key={i}
                                entering={FadeInUp
                                    .delay(i * 100)
                                    .duration(300)
                                    .easing(Easing.inOut(Easing.quad))
                                }
                                style={{
                                    height: taskHeight
                                }}
                                className="w-full rounded-2xl overflow-hidden"
                            >
                                <Skeleton delay={i * 200} />
                            </Animated.View>
                        ))
                    }
                </View>
            );
        }
        return null;
    }, [loading]);

    const listEmptyComponent = useCallback(() => {
        if (!loading && value.trim().length > 0) {
            return (
                <View className="w-full flex justify-center items-center gap-4 pt-10">
                    <MaterialIcons
                        name="playlist-remove"
                        size={120}
                        color={theme == "dark" ? "rgba(255, 255, 255, .1)" : "rgba(0, 0, 0, .1)"}
                    />
                    <Text className="dark:text-white/50 text-black/50 font-bold text-lg tracking-wider">
                        {t("tasks_search_tasks_empty")}
                    </Text>
                </View>
            );
        }
        return null;
    }, [loading, i18n.language, value, theme]);

    useEffect(() => {
        const { remove } = Keyboard.addListener("keyboardDidHide", () => {
            if (!textInputRef.current) return;
            textInputRef.current.blur();
        });

        return () => remove();
    }, []);

    const handleClose = useCallback(() => {
        searchTimeout.current && clearTimeout(searchTimeout.current);
        closeTimeout.current && clearTimeout(closeTimeout.current);
        textInputRef.current?.blur();
        emitter.emit(SHOW_NAVBAR);
        closeTimeout.current = setTimeout(() => {
            setSearchSectionActive(false);
            setCount(0);
            setTasks([]);
            setValue("");
            setLoading(false);
        }, 500);
    }, []);

    useEffect(() => {
        const { remove } = BackHandler.addEventListener("hardwareBackPress", () => {
            if (searchSectionActive) {
                handleClose();

                return true;
            }

            return false;
        });

        sectionActive.value = searchSectionActive;

        if (!searchSectionActive) {
            handleClose();
        }
        else {
            textInputRef.current?.focus();
        }

        return () => {
            remove();
            searchTimeout.current && clearTimeout(searchTimeout.current);
        };
    }, [searchSectionActive]);

    const onMomentumScrollEnd = useAnimatedProps(() => ({
        onMomentumScrollEnd: () => {
            if (scrollY.value > 0 && scrollY.value < (scrollCheckPoint * .5)) {
                flatListRef.current?.scrollToOffset({
                    offset: 0,
                    animated: true,
                });
            }
            else if (scrollY.value >= (scrollCheckPoint * .5) && scrollY.value < scrollCheckPoint) {
                flatListRef.current?.scrollToOffset({
                    offset: scrollCheckPoint,
                    animated: true,
                });
            }
        }
    }));

    const getItemLayout = useCallback((_data: any, index: number) => ({
        length: (taskHeight + tasksGap),
        offset: index * (taskHeight + tasksGap),
        index,
    }), [taskHeight, tasksGap]);

    const onEndReached = useCallback(() => {
        if (tasks.length < count && !loading) {
            handleSearch(value, true);
        }
    }, [tasks, count, loading]);

    useEffect(() => {
        screenHeightShared.value = screenHeight;
    }, [screenHeightShared]);

    return (
        <Animated.View
            style={searchSectionAnimation}
            className="absolute left-0 top-0 w-screen h-screen dark:bg-black bg-white z-[100]"
        >
            <View className="w-full h-full flex items-center dark:bg-black bg-[rgba(0,0,0,.05)]">
                <LinearGradient
                    colors={theme == "dark" ?
                        ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .8)", "rgba(0, 0, 0, 0)"]
                        :
                        ["rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 0)"]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    locations={[.5, .6, 1]}
                    className="absolute left-0 top-0 w-full z-[10]"
                >
                    <LinearGradient
                        colors={theme == "dark" ?
                            ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .8)", "rgba(0, 0, 0, 0)"]
                            :
                            ["rgba(0, 0, 0, .06)", "rgba(0, 0, 0, .06)", "rgba(255, 255, 255, .2)"]
                        }
                        start={{ x: 0, y: 0 }}
                        end={{ x: 0, y: 1 }}
                        locations={[.5, .6, 1]}
                        className="w-full flex flex-row justify-between px-3 pt-2 pb-8"
                    >
                        <Pressable
                            onPress={() => {
                                setSearchSectionActive(false);
                                emitter.emit(SHOW_NAVBAR);
                            }}
                            android_ripple={{
                                color: theme == "dark" ? "rgba(255, 255, 255, .2))" : "rgba(0, 0, 0, .1)",
                                foreground: true,
                                borderless: true,
                                radius: 25,
                            }}
                            className="dark:bg-black bg-white rounded-full"
                        >
                            <View className="flex flex-row gap-3 p-3 dark:bg-white/10 bg-white rounded-full border  dark:border-white/10 border-black/10">
                                <Entypo
                                    name="chevron-left"
                                    size={30}
                                    color={theme == "dark" ? "rgba(255, 255, 255, .5)" : "rgba(0, 0, 0, .5)"}
                                />
                            </View>
                        </Pressable>

                        <Animated.View
                            onLayout={(e) => textInputWidth.value = e.nativeEvent.layout.width}
                            style={textInputAnimation}
                            className="absolute right-0 top-0 w-[80%] flex items-center overflow-hidden"
                        >
                            <KeyboardAvoidingView
                                behavior={Platform.OS === "android" ? "height" : "padding"}
                                className="w-full flex items-center px-2 dark:bg-black bg-white"
                            >
                                <TextInput
                                    ref={textInputRef}
                                    placeholder={t("tasks_search")}
                                    cursorColor={COLORS.emerald[500]}
                                    selectionColor={COLORS.emerald[500]}
                                    placeholderTextColor={theme === "dark" ? "rgba(255, 255, 255, .3)" : "rgba(0, 0, 0, .3)"}
                                    value={value}
                                    onChangeText={(e) => {
                                        setValue(e);
                                        handleSearch(e);
                                    }}
                                    onSubmitEditing={() => handleSearch(value)}
                                    className="w-full h-16 text-xl dark:text-white/90 text-black dark:bg-white/10 bg-white rounded-2xl pl-6 pr-14 border-b dark:border-white/20 border-black/20"
                                />

                                <PressableAnimated
                                    onPress={() => value.trim().length == 0 ? textInputRef.current?.focus() : handleSearch(value)}
                                    className="absolute top-4 right-6 z-[1]"
                                >
                                    <FontAwesome5
                                        name="search"
                                        size={24}
                                        color={theme == "dark" ? "rgba(255, 255, 255, .5)" : "rgba(0, 0, 0, .6)"}
                                    />
                                </PressableAnimated>
                            </KeyboardAvoidingView>
                        </Animated.View>
                    </LinearGradient>
                </LinearGradient>

                <Animated.FlatList
                    ref={flatListRef}
                    horizontal={false}
                    showsVerticalScrollIndicator={false}
                    windowSize={limit}
                    removeClippedSubviews
                    initialNumToRender={limit}
                    maxToRenderPerBatch={Math.round(tasks.length / 2)}
                    getItemLayout={getItemLayout}
                    data={tasks}
                    keyExtractor={(task) => (task as TaskType).idTask}
                    renderItem={renderItem}
                    scrollEventThrottle={16}
                    onScroll={onSearchScroll}
                    animatedProps={onMomentumScrollEnd}
                    onEndReachedThreshold={.1}
                    onEndReached={onEndReached}
                    ListEmptyComponent={listEmptyComponent}
                    ListFooterComponent={listFooterComponent}
                    className="w-full"
                    contentContainerStyle={{
                        gap: tasksGap,
                        paddingBottom: taskHeight
                    }}
                    contentContainerClassName="w-full flex pt-[150px] px-3"
                />

                <LinearGradient
                    colors={theme == "dark" ?
                        ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .6)", "rgba(0, 0, 0, 0)"]
                        :
                        ["rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 0)"]
                    }
                    locations={[.5, .6, 1]}
                    start={{ x: 0, y: 1 }}
                    end={{ x: 0, y: 0 }}
                    style={{
                        transform: [
                            {
                                translateY: -35,
                            }
                        ]
                    }}
                    className="absolute left-0 bottom-0 w-full z-[10]"
                >
                    <LinearGradient
                        colors={theme == "dark" ?
                            ["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, .6)", "rgba(0, 0, 0, 0)"]
                            :
                            ["rgba(0, 0, 0, .06)", "rgba(0, 0, 0, .06)", "rgba(0, 0, 0, 0)"]
                        }
                        locations={[.5, .6, 1]}
                        start={{ x: 0, y: 1 }}
                        end={{ x: 0, y: 0 }}
                        className="w-full h-[50px]"
                    />
                </LinearGradient>
            </View>
        </Animated.View>
    );
}, (prev, next) => (
    Object.is(prev.context.searchSectionActive, next.context.searchSectionActive)
    &&
    Object.is(prev.context.setSearchSectionActive, next.context.setSearchSectionActive)
));