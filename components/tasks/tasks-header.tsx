import { COLORS } from "@/constants/colors";
import { HIDE_NAVBAR, UNTOUCHABLE_NAVBAR } from "@/constants/emitters";
import { TasksDataContext } from "@/hooks/tasks/use-tasks-data";
import { useTheme } from "@/hooks/use-theme";
import { emitter } from "@/lib/event-emitter";
import { FolderType } from "@/types/database/folder";
import { AntDesign, MaterialCommunityIcons } from "@expo/vector-icons";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import Octicons from "@expo/vector-icons/Octicons";
import clsx from "clsx";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { GestureResponderEvent, Pressable, Text, useWindowDimensions, Vibration, View } from "react-native";
import Animated, { Easing, Extrapolation, FadeInUp, FadeOutDown, FadeOutUp, interpolate, SharedValue, SlideInLeft, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { PageTitle } from "../page-title";
import { PressableAnimated, PressableAnimatedProps } from "../pressable-animated";
import { Skeleton } from "../skeleton";
import { TextAnimated } from "../text-animated";
import { DEFAULT_FOLDER, folderContextMenuWidth } from "./tasks-pager";

interface FolderButtonProps extends PressableAnimatedProps {
    children: Array<string> | string;
    active?: boolean;
}

const FolderButton = memo(({ children, active = false, ...rest }: FolderButtonProps) => {
    const { theme } = useTheme();

    return (
        <PressableAnimated
            {...rest}
            scale={.95}
            className="w-full dark:bg-black bg-white rounded-xl"
        >
            <View
                style={{
                    backgroundColor: active ?
                        (theme == "dark" ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)")
                        :
                        (theme == "dark" ? "rgba(255, 255, 255, .2)" : "rgba(255, 255, 255, 1)")
                }}
                className="min-w-[100px] flex flex-row justify-center items-center px-3 rounded-xl border dark:border-white/10 border-black/10"
            >
                <TextAnimated
                    dark={active ? "rgba(0, 0, 0, .8)" : "rgba(255, 255, 255, .8)"}
                    light={active ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)"}
                    numberOfLines={1}
                    className={clsx(
                        "text-lg",
                        active && "font-bold",
                    )}
                >
                    {children}
                </TextAnimated>
            </View>
        </PressableAnimated>
    );
});

export const scrollCheckPoint = 100;

export type PositionType = number | null;

interface Props {
    context: Pick<TasksDataContext, "loading" | "tasks" | "folders" | "currentFilter" | "currentFolder" | "refreshTranslateY" | "setCurrentFolder" | "setSearchSectionActive" | "setCurrentFilter" | "setTasksSelected" | "tasksSelected" | "handleTogglePinTasks" | "handleMarkDone" | "setFolderSelected" | "deleting">;
    foldersModalActive: SharedValue<boolean>;
    position: SharedValue<PositionType>;
}

export const TasksHeader = memo(({ context, foldersModalActive, position: selectPosition }: Props) => {
    const { loading, tasks, folders, currentFilter, currentFolder, refreshTranslateY, setCurrentFolder, setSearchSectionActive, setCurrentFilter, setTasksSelected, tasksSelected, handleTogglePinTasks, handleMarkDone, setFolderSelected, deleting } = context;
    const { theme } = useTheme();
    const { t, i18n } = useTranslation();
    const foldersFlatListRef = useRef<Animated.FlatList>(null);
    const { width: screenWidth } = useWindowDimensions();
    const screenWidthShared = useSharedValue<number>(screenWidth);
    const filterScrollViewRef = useRef<Animated.ScrollView>(null);
    const loadingShared = useSharedValue<boolean>(loading);
    const refreshPosition = useSharedValue<number>(0);
    const router = useRouter();
    const tasksSelectedShared = useSharedValue<boolean>(false);
    const contextMenuActive = useSharedValue<boolean>(false);
    const [taskNotPinned, setTaskNotPinned] = useState<boolean>(false);
    const folderWidth = 120;

    const onFolderPress = useCallback((folder: FolderType, index: number) => {
        if ((!currentFolder && index == 0) || (currentFolder && folder.idFolder == currentFolder)) return;
        setCurrentFolder(index == 0 ? null : folder.idFolder);
        foldersFlatListRef.current?.scrollToIndex({
            index,
        });
    }, [currentFolder]);

    const onFolderLongPress = useCallback((e: GestureResponderEvent, folder: FolderType, index: number) => {
        if (index == 0 || tasksSelected.length > 0) return;
        const { pageX } = e.nativeEvent;
        let x = pageX;

        if (pageX > (screenWidth / 2)) {
            x = pageX - folderContextMenuWidth;
        }

        selectPosition.value = x;
        setFolderSelected(folder);
        Vibration.vibrate(100);
        emitter.emit(UNTOUCHABLE_NAVBAR);
    }, [screenWidth, tasksSelected]);

    const foldersRenderItem = useCallback(({ item: folder, index }: { item: FolderType; index: number }) => {
        const isActive = index === 0 ? currentFolder === null : currentFolder === folder.idFolder;

        return (
            <Animated.View
                entering={FadeInUp
                    .delay(index * 100)
                    .duration(300)
                    .easing(Easing.inOut(Easing.quad))
                }
                exiting={FadeOutUp
                    .duration(500)
                    .easing(Easing.inOut(Easing.quad))
                }
                style={{
                    width: folderWidth,
                }}
            >
                <FolderButton
                    key={folder.idFolder}
                    active={isActive}
                    onPress={() => onFolderPress(folder, index)}
                    delayLongPress={150}
                    onLongPress={(e) => onFolderLongPress(e, folder, index)}
                >
                    {
                        index == 0 ?
                            t("tasks_all_folders")
                            :
                            folder.title.charAt(0).toUpperCase() + folder.title.slice(1).toLowerCase()
                    }
                </FolderButton>
            </Animated.View>
        );
    }, [currentFolder, onFolderPress, i18n.language, onFolderLongPress]);

    useEffect(() => {
        screenWidthShared.value = screenWidth;
    }, [screenWidth]);

    const refreshPanAnimation = useAnimatedStyle(() => ({
        left: refreshPosition.value,
        transform: [
            {
                translateY: interpolate(
                    refreshTranslateY.value,
                    [0, 90],
                    [185, 230],
                    Extrapolation.CLAMP,
                ),
            }
        ],
        opacity: (loadingShared.value && refreshTranslateY.value >= 100 ?
            withRepeat(
                withSequence(
                    withTiming(1, {
                        duration: 500,
                        easing: Easing.inOut(Easing.quad),
                    }),
                    withDelay(
                        500,
                        withTiming(.5, {
                            duration: 500,
                            easing: Easing.inOut(Easing.quad),
                        }),
                    )
                ),
                Infinity,
                true,
            )
            :
            (
                refreshTranslateY.value == 0 ?
                    withTiming(0, {
                        duration: 300,
                        easing: Easing.inOut(Easing.linear),
                    })
                    :
                    1
            )
        ),
    }));

    const showRefreshAnimation = useAnimatedStyle(() => ({
        transform: [
            {
                translateY: interpolate(
                    refreshTranslateY.value,
                    [60, 100],
                    [0, 150],
                    Extrapolation.CLAMP,
                ),
            }
        ]
    }));

    useEffect(() => {
        loadingShared.value = loading;
        if (!loading) {
            refreshTranslateY.value = withTiming(0, {
                duration: 500,
                easing: Easing.inOut(Easing.quad),
            });
        }
    }, [loading]);

    const onFilterButtonPress = useCallback((value: typeof currentFilter) => {
        if (currentFilter != value) {
            setCurrentFilter(value);
            setTasksSelected([]);
        }
    }, [currentFilter]);

    useEffect(() => {
        filterScrollViewRef.current?.scrollTo({
            x: (currentFilter - 1) * (100 + 10),
        });
    }, [currentFilter]);

    const displayedFolders = useMemo(() => {
        return [
            DEFAULT_FOLDER,
            ...folders,
        ];
    }, [folders]);

    const displayedFilters = useMemo(() => {
        return ([
            t("tasks_filter_all"),
            t("tasks_filter_done"),
            t("tasks_filter_not_done"),
        ]);
    }, [i18n.language]);

    const pageTitleSelectAnimation = useAnimatedStyle(() => ({
        transform: [
            {
                scale: withTiming(tasksSelectedShared.value ? 0 : 1, {
                    duration: 300,
                    easing: Easing.inOut(Easing.quad),
                }),
            }
        ],
        opacity: withTiming(tasksSelectedShared.value ? 0 : 1, {
            duration: 300,
            easing: Easing.inOut(Easing.quad),
        }),
    }));

    const selectAnimation = useAnimatedStyle(() => ({
        transform: [
            {
                scale: withTiming(tasksSelectedShared.value ? 1 : 0, {
                    duration: 300,
                    easing: Easing.inOut(Easing.quad),
                }),
            }
        ],
        opacity: withTiming(tasksSelectedShared.value ? 1 : 0, {
            duration: 300,
            easing: Easing.inOut(Easing.quad),
        }),
        pointerEvents: tasksSelectedShared.value ? "auto" : "none",
    }));

    useEffect(() => {
        tasksSelectedShared.value = tasksSelected.length > 0;
        setTaskNotPinned(tasksSelected.some(item => !item.pinned));
    }, [tasksSelected]);

    const contextMenuContainerAnimation = useAnimatedStyle(() => ({
        pointerEvents: contextMenuActive.value ? "auto" : "none",
    }));

    const contextMenuAnimation = useAnimatedStyle(() => ({
        transform: [
            {
                translateX: -15,
            },
            {
                translateY: 40,
            },
            {
                scale: withTiming((contextMenuActive.value && tasksSelectedShared.value) ? 1 : 0, {
                    duration: 300,
                    easing: Easing.inOut(Easing.quad),
                }),
            },
        ],
        pointerEvents: (contextMenuActive.value && tasksSelectedShared.value) ? "auto" : "none",
    }));

    const getItemLayout = useCallback((_data: unknown, index: number) => ({
        length: folderWidth,
        offset: index * folderWidth,
        index,
    }), []);

    return (
        <View className="absolute w-full z-[50]">
            <LinearGradient
                colors={theme == "dark" ?
                    ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, 1)", "rgba(0, 0, 0, 0)"]
                    :
                    ["rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 0)"]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                locations={theme == "dark" ? [0, .8, 1] : [0, .9, 1]}
                className="w-full h-full"
            >
                <LinearGradient
                    colors={theme == "dark" ?
                        ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, 1)", "rgba(0, 0, 0, 0)"]
                        :
                        ["rgba(0, 0, 0, .06)", "rgba(0, 0, 0, .06)", "rgba(255, 255, 255, .2)"]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    locations={theme == "dark" ? [0, .8, 1] : [0, .9, 1]}
                    className="w-full h-full flex items-center pb-10"
                >
                    {/* Header */}

                    <View className="w-full flex items-center">
                        <Animated.View
                            style={pageTitleSelectAnimation}
                            className="w-full flex flex-row items-center"
                        >
                            <PageTitle>
                                <View className="w-full flex flex-row items-center gap-2 overflow-hidden">
                                    <FontAwesome6
                                        name="list-check"
                                        size={20}
                                        color={COLORS.emerald[500]}
                                    />

                                    <Text
                                        numberOfLines={1}
                                        className="text-2xl text-emerald-500 font-bold"
                                    >
                                        {t("tasks_page_title")}
                                    </Text>
                                </View>
                            </PageTitle>
                        </Animated.View>

                        <Animated.View
                            style={selectAnimation}
                            className="absolute left-0 top-0 w-full dark:bg-black bg-white z-[10]"
                        >
                            <View className="w-full flex flex-row justify-between items-center px-3 dark:bg-black bg-black/5">
                                <PressableAnimated
                                    scale={.95}
                                    onPress={() => setTasksSelected([])}
                                    className="size-[50px] dark:bg-black bg-white rounded-full"
                                >
                                    <View className="size-full flex justify-center items-center dark:bg-white/10 bg-white rounded-full border-2 dark:border-white/5 border-black/5">
                                        <FontAwesome6
                                            name="xmark"
                                            size={25}
                                            color={theme == "dark" ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)"}
                                        />
                                    </View>
                                </PressableAnimated>

                                <PressableAnimated
                                    onPress={() => {
                                        contextMenuActive.value = true;
                                    }}
                                    className="w-[10%] h-full flex justify-center items-center"
                                >
                                    <FontAwesome6
                                        name="ellipsis-vertical"
                                        size={25}
                                        color={theme == "dark" ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)"}
                                    />
                                </PressableAnimated>
                            </View>
                        </Animated.View>

                        {/* Context menu */}

                        <Animated.View
                            style={contextMenuContainerAnimation}
                            className="absolute left-0 top-0 w-screen h-screen z-[100]"
                        >
                            <Pressable
                                onPress={() => {
                                    contextMenuActive.value = false;
                                }}
                                className="size-full"
                            />

                            <Animated.View
                                style={contextMenuAnimation}
                                className="absolute right-0 top-0 w-[200px] rounded-xl dark:bg-black bg-white"
                            >
                                <View
                                    style={{
                                        transform: [
                                            {
                                                translateY: 8,
                                            }
                                        ],
                                        filter: "blur(5px)"
                                    }}
                                    className="absolute size-full dark:bg-black/50 bg-black/30 rounded-xl"
                                />

                                <View className="size-full flex items-center gap-5 py-5 px-3 rounded-xl dark:bg-white/10 bg-white border-2 dark:border-white/5 border-black/5">
                                    <PressableAnimated
                                        scale={.95}
                                        onPress={() => {
                                            foldersModalActive.value = true;
                                            emitter.emit(HIDE_NAVBAR);
                                        }}
                                        className="w-full flex flex-row items-center gap-5"
                                    >
                                        <View>
                                            <MaterialCommunityIcons
                                                name="folder-move"
                                                size={25}
                                                color={theme == "dark" ? "rgba(255, 255, 255, .5)" : "rgba(0, 0, 0, .5)"}
                                            />
                                        </View>

                                        <View className="w-[70%]">
                                            <TextAnimated className="text-lg">
                                                {t("tasks_header_move_to")}
                                            </TextAnimated>
                                        </View>
                                    </PressableAnimated>

                                    <PressableAnimated
                                        scale={.95}
                                        onPress={() => handleMarkDone()}
                                        className="w-full flex flex-row items-center gap-5"
                                    >
                                        <View>
                                            <AntDesign
                                                name="check"
                                                size={23}
                                                color={theme == "dark" ? "rgba(255, 255, 255, .5)" : "rgba(0, 0, 0, .5)"}
                                            />
                                        </View>

                                        <View className="w-[70%]">
                                            <TextAnimated className="text-lg">
                                                {t("tasks_header_mark_done")}
                                            </TextAnimated>
                                        </View>
                                    </PressableAnimated>

                                    <PressableAnimated
                                        scale={.95}
                                        onPress={() => handleTogglePinTasks(taskNotPinned)}
                                        className="w-full flex flex-row items-center gap-5"
                                    >
                                        <View>
                                            <AntDesign
                                                name="pushpin"
                                                size={23}
                                                color={theme == "dark" ? "rgba(255, 255, 255, .5)" : "rgba(0, 0, 0, .5)"}
                                            />
                                        </View>

                                        <View className="w-[70%]">
                                            <TextAnimated className="text-lg">
                                                {taskNotPinned ? t("tasks_header_pin") : t("tasks_header_unpin")}
                                            </TextAnimated>
                                        </View>
                                    </PressableAnimated>
                                </View>
                            </Animated.View>
                        </Animated.View>
                    </View>

                    {/* Fake search input */}

                    <Animated.View
                        entering={FadeInUp
                            .duration(300)
                            .easing(Easing.inOut(Easing.quad))
                        }
                        className="w-full flex items-center px-3"
                    >
                        <Pressable
                            onPress={() => {
                                setTasksSelected([]);
                                setSearchSectionActive(true);
                                emitter.emit(HIDE_NAVBAR);
                            }}
                            className="w-full h-14 flex flex-row items-center mb-3 mt-2 px-2 dark:text-white/90 text-black dark:bg-white/10 bg-white/85 rounded-2xl border-b dark:border-white/20 border-black/20 pl-4 pr-12"
                        >
                            <TextAnimated className="opacity-40 text-lg">
                                {t("tasks_search")}
                            </TextAnimated>

                            <View
                                style={{
                                    transform: [
                                        {
                                            translateX: -20,
                                        },
                                        {
                                            translateY: 10,
                                        },
                                    ]
                                }}
                                className="absolute top-0 right-0 -z-[1] pointer-events-none"
                            >
                                <FontAwesome5
                                    name="search"
                                    size={24}
                                    color={theme == "dark" ? "rgba(255, 255, 255, .5)" : "rgba(0, 0, 0, .6)"}
                                />
                            </View>
                        </Pressable>
                    </Animated.View>

                    {/* Folders & filters */}

                    <View className="w-full flex items-center gap-1">

                        {/* Folders */}

                        <View className="flex items-center">
                            <View className="w-full flex flex-row items-center gap-5 px-3 py-1">
                                {
                                    loading && folders.length == 0 && !deleting.current && (
                                        <Animated.View
                                            entering={SlideInLeft
                                                .duration(300)
                                                .easing(Easing.inOut(Easing.quad))
                                            }
                                            exiting={FadeOutDown
                                                .duration(300)
                                                .easing(Easing.inOut(Easing.quad))
                                            }
                                            className="w-full"
                                        >
                                            <View className="w-[70%] sm:w-[300px] h-[30px] flex flex-row items-center rounded-3xl overflow-hidden">
                                                <Skeleton />
                                            </View>
                                        </Animated.View>
                                    )
                                }

                                {
                                    (!loading || folders.length > 0) && (
                                        <>
                                            <Animated.FlatList
                                                ref={foldersFlatListRef}
                                                horizontal
                                                showsHorizontalScrollIndicator={false}
                                                nestedScrollEnabled
                                                data={displayedFolders}
                                                keyExtractor={(folder) => folder.idFolder}
                                                renderItem={foldersRenderItem}
                                                getItemLayout={getItemLayout}
                                                scrollEventThrottle={16}
                                                initialNumToRender={10}
                                                updateCellsBatchingPeriod={0}
                                                windowSize={100}
                                                maxToRenderPerBatch={10}
                                                removeClippedSubviews={false}
                                                entering={SlideInLeft
                                                    .duration(300)
                                                    .easing(Easing.inOut(Easing.quad))
                                                }
                                                className="w-full"
                                                contentContainerClassName="flex flex-row items-center gap-[10px] pr-[40px]"
                                            />

                                            <LinearGradient
                                                colors={theme == "dark" ?
                                                    ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .8)", "rgba(0, 0, 0, 0)"]
                                                    :
                                                    ["rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 0)"]
                                                }
                                                start={{ x: 1, y: 0 }}
                                                end={{ x: 0, y: 0 }}
                                                locations={[0, .6, 1]}
                                                className="absolute right-0 top-0 z-[10]"
                                            >
                                                <LinearGradient
                                                    colors={theme == "dark" ?
                                                        ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .8)", "rgba(0, 0, 0, 0)"]
                                                        :
                                                        ["rgba(0, 0, 0, .06)", "rgba(0, 0, 0, .06)", "rgba(0, 0, 0, 0)"]
                                                    }
                                                    start={{ x: 1, y: 0 }}
                                                    end={{ x: 0, y: 0 }}
                                                    locations={[0, .6, 1]}
                                                    className="w-full h-full flex justify-center items-center pr-3 pl-6 py-1"
                                                >
                                                    <PressableAnimated onPress={() => {
                                                        router.navigate({
                                                            pathname: "/(protected)/(folders)/create",
                                                        });
                                                    }}>
                                                        <FontAwesome5
                                                            name="folder-plus"
                                                            size={25}
                                                            color={theme == "dark" ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)"}
                                                        />
                                                    </PressableAnimated>
                                                </LinearGradient>
                                            </LinearGradient>
                                        </>
                                    )
                                }
                            </View>
                        </View>

                        {/* Filters */}

                        <View className="w-full flex flex-row items-center gap-3 px-3 py-1">
                            {
                                loading && tasks.length == 0 && !deleting.current && (
                                    <Animated.View
                                        entering={SlideInLeft
                                            .delay(100)
                                            .duration(300)
                                            .easing(Easing.inOut(Easing.quad))
                                        }
                                        exiting={FadeOutDown
                                            .duration(300)
                                            .easing(Easing.inOut(Easing.quad))
                                        }
                                        className="w-[50%] sm:w-[200px] h-[30px] flex flex-row items-center rounded-3xl overflow-hidden"
                                    >
                                        <Skeleton />
                                    </Animated.View>
                                )
                            }

                            {
                                (!loading || tasks.length > 0) && (
                                    <LinearGradient
                                        colors={theme == "dark" ?
                                            ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, 1)", "rgba(0, 0, 0, 0)"]
                                            :
                                            ["rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 1)", "rgba(255, 255, 255, 0)"]
                                        }
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        locations={theme == "dark" ? [.5, .7, 1] : [.5, .8, 1]}
                                        className="absolute left-0 top-0 z-[1]"
                                    >
                                        <LinearGradient
                                            colors={theme == "dark" ?
                                                ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, 1)", "rgba(0, 0, 0, 0)"]
                                                :
                                                ["rgba(0, 0, 0, .06)", "rgba(0, 0, 0, .06)", "rgba(255, 255, 255, .2)"]
                                            }
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 0 }}
                                            locations={theme == "dark" ? [.5, .7, 1] : [.5, .8, 1]}
                                            className="w-[100px] h-full flex flex-row items-center gap-2 px-3 py-1"
                                        >
                                            <TextAnimated className="text-lg">
                                                {t("tasks_filter")}
                                            </TextAnimated>

                                            <FontAwesome5
                                                name="filter"
                                                size={15}
                                                color={theme === "dark" ? "rgba(255, 255, 255, .5)" : "rgba(0, 0, 0, .5)"}
                                            />
                                        </LinearGradient>
                                    </LinearGradient>
                                )
                            }

                            {
                                (!loading || tasks.length > 0) && (
                                    <Animated.ScrollView
                                        ref={filterScrollViewRef}
                                        horizontal
                                        showsHorizontalScrollIndicator={false}
                                        nestedScrollEnabled
                                        entering={SlideInLeft
                                            .duration(300)
                                            .easing(Easing.inOut(Easing.quad))
                                        }
                                        className="w-full"
                                        contentContainerClassName="flex flex-row items-center gap-[10px] pl-[85px] pr-[30px]"
                                    >
                                        {
                                            displayedFilters.map((item, i) => (
                                                <Animated.View
                                                    key={i}
                                                    entering={FadeInUp
                                                        .delay(i * 200)
                                                        .duration(300)
                                                        .easing(Easing.inOut(Easing.quad))
                                                    }
                                                >
                                                    <PressableAnimated
                                                        scale={.95}
                                                        onPress={() => onFilterButtonPress((i + 1) as 1 | 2 | 3)}
                                                        style={{
                                                            backgroundColor: currentFilter == (i + 1) ?
                                                                (theme == "dark" ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)")
                                                                :
                                                                (theme == "dark" ? "rgba(255, 255, 255, .2)" : "rgba(255, 255, 255, .8)")
                                                        }}
                                                        className="w-[100px] flex flex-row justify-center items-center px-3 rounded-xl border dark:border-white/10 border-black/10"
                                                    >
                                                        <TextAnimated
                                                            dark={currentFilter == (i + 1) ? "rgba(0, 0, 0, .8)" : "rgba(255, 255, 255, .8)"}
                                                            light={currentFilter == (i + 1) ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)"}
                                                            className={clsx(
                                                                "text-lg",
                                                                currentFilter == i + 1 && "font-bold",
                                                            )}
                                                        >
                                                            {item}
                                                        </TextAnimated>
                                                    </PressableAnimated>
                                                </Animated.View>
                                            ))
                                        }
                                    </Animated.ScrollView>
                                )
                            }

                            <LinearGradient
                                colors={theme == "dark" ?
                                    ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .5)", "rgba(0, 0, 0, 0)"]
                                    :
                                    ["rgba(255, 255, 255, 1)", "rgba(255, 255, 255, .8)", "rgba(255, 255, 255, 0)"]
                                }
                                start={{ x: 1, y: 0 }}
                                end={{ x: 0, y: 0 }}
                                locations={[.5, .6, 1]}
                                className="absolute right-0 h-full z-[1]"
                            >
                                <LinearGradient
                                    colors={theme == "dark" ?
                                        ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .5)", "rgba(0, 0, 0, 0)"]
                                        :
                                        ["rgba(0, 0, 0, .06)", "rgba(0, 0, 0, .06)", "rgba(0, 0, 0, 0)"]
                                    }
                                    start={{ x: 1, y: 0 }}
                                    end={{ x: 0, y: 0 }}
                                    locations={[.5, .6, 1]}
                                    className="w-[50px] h-full"
                                />
                            </LinearGradient>
                        </View>
                    </View>
                </LinearGradient>
            </LinearGradient>

            {/* Refresh */}

            <Animated.View
                onLayout={(e) => refreshPosition.value = (screenWidth / 2) - (e.nativeEvent.layout.width / 2)}
                style={refreshPanAnimation}
                className="absolute size-[50px] z-[100] rounded-full pointer-events-none dark:bg-black bg-white"
            >
                <View
                    style={{
                        transform: [
                            {
                                translateY: 8,
                            }
                        ],
                        filter: "blur(5px)",
                    }}
                    className="absolute size-full rounded-full bg-black/30"
                />

                <View className="size-full flex justify-center items-center rounded-full dark:bg-white/10 bg-white border dark:border-white/10 border-black/20">
                    <Octicons
                        name="tasklist"
                        size={25}
                        color={theme == "dark" ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)"}
                    />
                </View>

                <View className="absolute size-full flex justify-center items-center z-[1] rounded-full overflow-hidden">
                    <Animated.View
                        style={showRefreshAnimation}
                        className="absolute size-full flex justify-center items-center rounded-full dark:bg-black bg-white"
                    >
                        <View className="size-full dark:bg-white/20 bg-black/80 rounded-full" />
                    </Animated.View>
                </View>
            </Animated.View>
        </View>
    );
}, (prev, next) => {
    return (
        Object.is(prev.context.tasks, next.context.tasks)
        &&
        Object.is(prev.context.currentFilter, next.context.currentFilter)
        &&
        Object.is(prev.context.currentFolder, next.context.currentFolder)
        &&
        Object.is(prev.context.folders, next.context.folders)
        &&
        Object.is(prev.context.loading, next.context.loading)
        &&
        Object.is(prev.context.refreshTranslateY, next.context.refreshTranslateY)
        &&
        Object.is(prev.context.setCurrentFilter, next.context.setCurrentFilter)
        &&
        Object.is(prev.context.setCurrentFolder, next.context.setCurrentFolder)
        &&
        Object.is(prev.context.setSearchSectionActive, next.context.setSearchSectionActive)
        &&
        Object.is(prev.context.setTasksSelected, next.context.setTasksSelected)
        &&
        Object.is(prev.context.tasksSelected, next.context.tasksSelected)
        &&
        Object.is(prev.context.handleTogglePinTasks, next.context.handleTogglePinTasks)
        &&
        Object.is(prev.context.handleMarkDone, next.context.handleMarkDone)
        &&
        Object.is(prev.context.setFolderSelected, next.context.setFolderSelected)
    );
});