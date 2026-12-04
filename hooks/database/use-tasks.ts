import { useDatabase } from "@/hooks/database/use-database";
import { FolderType } from "@/types/database/folder";
import { SyncAction, SyncTable } from "@/types/database/sync";
import { SQLiteTaskType, TaskType } from "@/types/database/task";
import { createId } from "@paralleldrive/cuid2";
import { endOfDay, startOfDay } from "date-fns";

export const useTasks = () => {
    const { db } = useDatabase();

    async function getTasks(idUser: string, limit: number = 10, offset: number = 0, archived: boolean | null = null, type: TaskType["type"] = "task"): Promise<TaskType[] | unknown> {
        if (!db) return;

        try {
            let result: SQLiteTaskType[] = [];

            if (archived != null) {
                result = await db.getAllAsync(`
                    SELECT * 
                    FROM task 
                    WHERE archived = ? 
                    AND type = ? 
                    AND id_user = ? 
                    ORDER BY updated_at DESC
                    LIMIT ? 
                    OFFSET ?
                    `,
                    [
                        archived ? 1 : 0,
                        type,
                        idUser,
                        limit,
                        offset,
                    ]
                );
            }
            else {
                result = await db.getAllAsync(`
                    SELECT * 
                    FROM task 
                    WHERE type = ? 
                    AND id_user = ? 
                    ORDER BY updated_at DESC, pinned DESC 
                    LIMIT ? 
                    OFFSET ?
                    `,
                    [
                        type,
                        idUser,
                        limit,
                        offset,
                    ]
                );
            }

            const dataParsed: TaskType[] = result.length > 0 ?
                result.map((item) => {
                    const { id_task, id_folder, id_user, done, start_at, end_at, archived, notification_id, created_at, updated_at, ...rest } = item;

                    return ({
                        ...rest,
                        idTask: id_task,
                        idFolder: id_folder,
                        idUser: id_user,
                        startAt: start_at,
                        endAt: end_at ? new Date(end_at) : null,
                        archived: Boolean(archived),
                        done: Boolean(done),
                        pinned: Boolean(item.pinned),
                        notificationId: notification_id,
                        createdAt: created_at,
                        updatedAt: updated_at,
                    });
                })
                :
                [];

            return dataParsed;
        }
        catch (e) {
            throw e;
        }
    }

    async function getTasksByDate(idUser: string, date: Date, limit: number = 10, offset: number = 0): Promise<TaskType[] | unknown> {
        if (!db) return;
        const start = startOfDay(date).getTime();
        const end = endOfDay(date).getTime();

        try {
            const result = await db.getAllAsync("SELECT * FROM task WHERE type = ? AND start_at >= ? AND start_at <= ? AND id_user = ? ORDER BY updated_at DESC LIMIT ? OFFSET ?", ["event", start, end, idUser, limit, offset]) as SQLiteTaskType[];

            const dataParsed: TaskType[] = result.length > 0 ? result.map((item) => {
                const { id_task, id_folder, id_user, start_at, end_at, archived, done, notification_id, remind_before, created_at, updated_at, ...rest } = item;

                return ({
                    ...rest,
                    idTask: id_task,
                    idFolder: id_folder,
                    idUser: id_user,
                    startAt: start_at,
                    endAt: end_at ? new Date(end_at) : null,
                    archived: Boolean(archived),
                    done: Boolean(done),
                    pinned: Boolean(item.pinned),
                    notificationId: notification_id,
                    remindBefore: remind_before,
                    createdAt: created_at,
                    updatedAt: updated_at,
                });
            }) : [];

            return dataParsed;
        }
        catch (e) {
            throw e;
        }
    }

    async function getTasksCount(idUser: string, archived: boolean | null): Promise<number | unknown> {
        if (!db) return;

        try {
            let data: { count: number } = { count: 0 };

            if (archived != null) {
                data = await db.getFirstAsync("SELECT COUNT(*) as count FROM task WHERE archived = ? AND type = ? AND id_user = ?", [archived ? 1 : 0, "task", idUser]) as { count: number };
            }
            else {
                data = await db.getFirstAsync("SELECT COUNT(*) as count FROM task WHERE type = ? AND id_user = ?", ["task", idUser]) as { count: number };
            }

            return data.count ?? 0;
        }
        catch (e) {
            throw e;
        }
    }

    async function getTasksCountByDate(idUser: string, date: Date): Promise<number | unknown> {
        if (!db) return;
        const start = startOfDay(date).getTime();
        const end = endOfDay(date).getTime();

        try {
            const data = await db.getFirstAsync("SELECT COUNT(*) as count FROM task WHERE type = ? AND start_at >= ? AND start_at <= ? AND id_user = ?", ["event", start, end, idUser]) as { count: number };

            return data.count ?? 0;
        }
        catch (e) {
            throw e;
        }
    }

    async function searchTasks(idUser: string, value: string, limit: number = 0, offset: number = 0, archived: boolean | null = null, type: TaskType["type"] = "task"): Promise<{
        data: TaskType[];
        count: number;
    } | unknown> {
        if (!db) return;
        const valueFormatted = `%${value.trim()}%`;

        try {
            let data: SQLiteTaskType[] = [];
            let dataCount: { count: number } = { count: 0 };

            if (type == "event") {
                data = await db.getAllAsync("SELECT * FROM task WHERE (title LIKE ? OR content LIKE ?) AND type = ? AND id_user = ? ORDER BY updated_at LIMIT ? OFFSET ?", [valueFormatted, valueFormatted, type, idUser, limit, offset]) as SQLiteTaskType[];

                dataCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM task WHERE (title LIKE ? OR content LIKE ?) AND type = ? AND id_user = ?", [valueFormatted, valueFormatted, type, idUser]) as { count: number };
            }
            else {
                if (archived != null) {
                    data = await db.getAllAsync("SELECT * FROM task WHERE (title LIKE ? OR content LIKE ?) AND archived = ? AND type = ? AND id_user = ? ORDER BY updated_at LIMIT ? OFFSET ?", [valueFormatted, valueFormatted, archived ? 1 : 0, type, idUser, limit, offset]) as SQLiteTaskType[];

                    dataCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM task WHERE (title LIKE ? OR content LIKE ?) AND archived = ? AND type = ? AND id_user = ?", [valueFormatted, valueFormatted, archived ? 1 : 0, type, idUser]) as { count: number };
                }
                else {
                    data = await db.getAllAsync("SELECT * FROM task WHERE (title LIKE ? OR content LIKE ?) AND type = ? AND id_user = ? ORDER BY updated_at LIMIT ? OFFSET ?", [valueFormatted, valueFormatted, type, idUser, limit, offset]) as SQLiteTaskType[];

                    dataCount = await db.getFirstAsync("SELECT COUNT(*) as count FROM task WHERE (title LIKE ? OR content LIKE ?) AND type = ? AND id_user = ?", [valueFormatted, valueFormatted, type, idUser]) as { count: number };
                }
            }

            const dataParsed = data.length > 0 ? data.map(item => {
                const { id_task, id_folder, id_user, start_at, end_at, archived, done, pinned, notification_id, created_at, updated_at, ...rest } = item;

                return ({
                    ...rest,
                    idTask: id_task,
                    idFolder: id_folder,
                    idUser: id_user,
                    startAt: start_at,
                    endAt: end_at ? new Date(end_at) : null,
                    archived: Boolean(archived),
                    done: Boolean(done),
                    pinned: Boolean(pinned),
                    notificationId: notification_id,
                    createdAt: created_at,
                    updatedAt: updated_at,
                } as TaskType);
            }) : [];

            return {
                data: dataParsed,
                count: dataCount.count,
            };
        }
        catch (e) {
            throw e;
        }
    }

    async function toggleArchiveTasks(idUser: string, data: Array<TaskType["idTask"]>, archived: boolean = false): Promise<boolean | unknown> {
        if (!db) return;
        if (data.length == 0) return true;
        const placeholder = Array(data.length).fill(0).map((_) => "?").join(",");

        try {
            await db.withTransactionAsync(async () => {
                if (archived) {
                    await db.runAsync(`
                        UPDATE task 
                        set 
                            archived = ?,
                            pinned = 0 
                        WHERE id_task IN (${placeholder})`
                        ,
                        [
                            archived ? 1 : 0,
                            ...data
                        ]
                    );
                }
                else {
                    await db.runAsync(`
                        UPDATE task 
                        set archived = ? 
                        WHERE id_task IN (${placeholder})`
                        ,
                        [
                            archived ? 1 : 0,
                            ...data
                        ]
                    );
                }

                await db.runAsync(`
                    DELETE FROM sync_queue 
                    WHERE id_entity IN (${placeholder})
                    AND id_user = ?
                    `,
                    [
                        ...data,
                        idUser,
                    ]
                );

                for (const task of data) {
                    await db.runAsync(`
                        INSERT INTO sync_queue (
                            id,
                            id_user,
                            id_entity, 
                            entity_table, 
                            action
                        )
                        VALUES (?, ?, ?, ?, ?)
                        `,
                        [
                            createId(),
                            idUser,
                            task,
                            SyncTable.TASK,
                            SyncAction.INSERT,
                        ]
                    );
                }
            });

            return true;
        }
        catch (e) {
            throw e;
        }
    }

    async function deleteTasks(idUser: string, data: Array<TaskType["idTask"]>): Promise<boolean | unknown> {
        if (!db) return;
        if (data.length == 0) return true;
        const placeholder = Array(data.length).fill(0).map((_) => "?").join(",");

        try {
            await db.withTransactionAsync(async () => {
                await db.runAsync(`DELETE FROM task WHERE id_task IN (${placeholder})`, [...data]);

                await db.runAsync(`
                    DELETE FROM sync_queue 
                    WHERE id_entity IN (${placeholder})
                    AND id_user = ?
                    `,
                    [
                        ...data,
                        idUser,
                    ]
                );

                for (const task of data) {
                    await db.runAsync(`
                        INSERT INTO sync_queue (
                            id,
                            id_user,
                            id_entity, 
                            entity_table, 
                            action
                        )
                        VALUES (?, ?, ?, ?, ?)
                        `,
                        [
                            createId(),
                            idUser,
                            task,
                            SyncTable.TASK,
                            SyncAction.DELETE,
                        ]
                    );
                }
            });

            return true;
        }
        catch (e) {
            throw e;
        }
    }

    async function getTask(id: TaskType["idTask"], idUser: string, type: TaskType["type"] | null = null): Promise<TaskType | unknown> {
        if (!db) return;
        try {
            let task: (SQLiteTaskType & {
                folder_title: FolderType["title"];
            }) | null;

            if (type) {
                task = await db.getFirstAsync("SELECT t.*, f.title as folder_title FROM task t LEFT JOIN folder f ON t.id_folder = f.id_folder WHERE t.id_task = ? AND t.type = ? AND t.id_user = ?", [id, type, idUser]) as SQLiteTaskType & {
                    folder_title: FolderType["title"];
                }
            }
            else {
                task = await db.getFirstAsync("SELECT t.*, f.title as folder_title FROM task t LEFT JOIN folder f ON t.id_folder = f.id_folder WHERE t.id_task = ? AND t.id_user = ?", [id, idUser]) as SQLiteTaskType & {
                    folder_title: FolderType["title"];
                };
            }

            if (!task) {
                return null;
            }

            const { id_task, id_folder, id_user, folder_title, start_at, archived, end_at, done, pinned, remind_before, notification_id, created_at, updated_at, ...rest } = task;

            return {
                ...rest,
                idTask: id_task,
                idUser: id_user,
                idFolder: id_folder,
                folderTitle: folder_title,
                startAt: start_at,
                endAt: end_at ? new Date(end_at) : null,
                archived: Boolean(archived),
                done: Boolean(done),
                pinned: Boolean(pinned),
                remindBefore: remind_before,
                notificationId: notification_id,
                createdAt: created_at,
                updatedAt: updated_at,
            } as TaskType & {
                folderTitle: FolderType["title"];
            };
        }
        catch (e) {
            throw e;
        }
    }

    async function togglePinTask(idUser: string, tasks: TaskType["idTask"][], pin: boolean = false): Promise<boolean | unknown> {
        if (!db || tasks.length == 0) return;
        const placeholder = tasks.map(() => "?").join(",");

        try {
            await db.withTransactionAsync(async () => {
                await db.runAsync(`
                    UPDATE task 
                    SET pinned = ? 
                    WHERE id_task IN (${placeholder}) 
                    AND type = ?
                    `,
                    [
                        Number(pin),
                        ...tasks,
                        "task",
                    ]);

                await db.runAsync(`
                    DELETE FROM sync_queue 
                    WHERE id_entity IN (${placeholder})
                    AND id_user = ?
                    `,
                    [
                        ...tasks,
                        idUser,
                    ]
                );

                for (const task of tasks) {
                    await db.runAsync(`
                        INSERT INTO sync_queue (
                            id,
                            id_user,
                            id_entity, 
                            entity_table, 
                            action
                        )
                        VALUES (?, ?, ?, ?, ?)
                        `,
                        [
                            createId(),
                            idUser,
                            task,
                            SyncTable.TASK,
                            SyncAction.INSERT,
                        ]
                    );
                }
            });

            return true;
        }
        catch (e) {
            throw e;
        }
    }

    async function moveTasks(idUser: string, tasks: TaskType["idTask"][], folder: FolderType["idFolder"] | null): Promise<boolean | unknown> {
        if (!db || tasks.length == 0) return;
        const placeholder = tasks.map(() => "?").join(",");

        try {
            await db.withTransactionAsync(async () => {
                await db.runAsync(`
                    UPDATE task 
                    SET id_folder = ? 
                    WHERE id_task IN (${placeholder}) 
                    AND type = ?
                    `,
                    [
                        folder ? folder : null,
                        ...tasks,
                        "task"
                    ]
                );

                await db.runAsync(`
                    DELETE FROM sync_queue 
                    WHERE id_entity IN (${placeholder})
                    AND id_user = ?
                    `,
                    [
                        ...tasks,
                        idUser,
                    ]
                );

                for (const task of tasks) {
                    await db.runAsync(`
                        INSERT INTO sync_queue (
                            id,
                            id_user,
                            id_entity, 
                            entity_table, 
                            action
                        )
                        VALUES (?, ?, ?, ?, ?)
                        `,
                        [
                            createId(),
                            idUser,
                            task,
                            SyncTable.TASK,
                            SyncAction.INSERT,
                        ]
                    );
                }
            });

            return true;
        }
        catch (e) {
            throw e;
        }
    }

    async function markTasksDone(idUser: string, tasks: TaskType["idTask"][]): Promise<boolean | unknown> {
        if (!db || tasks.length == 0) return;
        const placeholder = tasks.map(() => "?").join(",");

        try {
            await db.withTransactionAsync(async () => {
                await db.runAsync(`
                    UPDATE task 
                    SET done = ? 
                    WHERE id_task IN (${placeholder}) 
                    AND type = ?
                    `,
                    [
                        1,
                        ...tasks,
                        "task"
                    ]
                );

                await db.runAsync(`
                    DELETE FROM sync_queue 
                    WHERE id_entity IN (${placeholder})
                    AND id_user = ?
                    `,
                    [
                        ...tasks,
                        idUser,
                    ]
                );

                for (const task of tasks) {
                    await db.runAsync(`
                        INSERT INTO sync_queue (
                            id,
                            id_user,
                            id_entity, 
                            entity_table, 
                            action
                        )
                        VALUES (?, ?, ?, ?, ?)
                        `,
                        [
                            createId(),
                            idUser,
                            task,
                            SyncTable.TASK,
                            SyncAction.INSERT,
                        ]
                    );
                }
            });

            return true;
        }
        catch (e) {
            throw e;
        }
    }

    async function createTask(idUser: string, task: Omit<TaskType, "idUser" | "createdAt" | "updatedAt" | "pinned" | "done">): Promise<boolean | unknown> {
        if (!db) return;

        try {
            await db.withTransactionAsync(async () => {
                if (task.type == "task") {
                    await db.runAsync(`
                        INSERT INTO task (
                            id_task,
                            id_user,
                            id_folder,
                            title,
                            content,
                            icon,
                            archived,
                            start_at,
                            notification_id,
                            type
                        )
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        `,
                        [
                            task.idTask,
                            idUser,
                            task.idFolder ?? null,
                            (task.title ?
                                task.title.trim() : null
                            ),
                            (task.content ?
                                task.content.trim() : null
                            ),
                            task.icon ?? null,
                            task.archived ? 1 : 0,
                            task.startAt,
                            task.notificationId,
                            task.type,
                        ]
                    );
                }
                else {
                    await db.runAsync(`
                        INSERT INTO task (
                            id_task,
                            id_user,
                            title,
                            content,
                            icon,
                            start_at,
                            end_at,
                            remind_before,
                            notification_id,
                            type
                        ) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        `,
                        [
                            task.idTask,
                            idUser,
                            (task.title ?
                                task.title.trim() : null
                            ),
                            (task.content ?
                                task.content.trim() : null
                            ),
                            task.icon ?? null,
                            task.startAt,
                            task.endAt ? String(task.endAt) : null,
                            task.remindBefore ?? null,
                            task.notificationId,
                            task.type,
                        ]
                    );
                }

                await db.runAsync(`
                    DELETE FROM sync_queue 
                    WHERE id_entity = ?
                    AND id_user = ?
                    `,
                    [
                        task.idTask,
                        idUser,
                    ]
                );

                await db.runAsync(`
                    INSERT INTO sync_queue (
                        id,
                        id_user,
                        id_entity, 
                        entity_table, 
                        action
                    )
                    VALUES (?, ?, ?, ?, ?)
                    `,
                    [
                        createId(),
                        idUser,
                        task.idTask,
                        SyncTable.TASK,
                        SyncAction.INSERT,
                    ]
                );
            });

            return true;
        }
        catch (e) {
            throw e;
        }
    }

    async function updateTaskNotificationId(id: TaskType["idTask"], notification: TaskType["notificationId"], type: TaskType["type"]): Promise<boolean | unknown> {
        if (!db) return;

        try {
            await db.runAsync(`
                UPDATE task 
                SET notification_id = ? 
                WHERE id_task = ? 
                AND type = ?
                `,
                [
                    notification,
                    id,
                    type
                ]
            );

            return true;
        }
        catch (e) {
            throw e;
        }
    }

    async function updateTask(idUser: string, id: TaskType["idTask"], data: Partial<TaskType>): Promise<boolean | unknown> {
        if (!db) return;
        let task: Partial<TaskType> = {
            ...data,
            startAt: data.startAt ? new Date(data.startAt).getTime() : new Date().getTime(),
        };

        try {
            await db.withTransactionAsync(async () => {
                await db.runAsync(`
                    UPDATE task 
                    SET 
                        id_folder = ?, 
                        title = ?,
                        content = ?,
                        icon = ?,
                        start_at = ?,
                        end_at = ?,
                        archived = ?,
                        remind_before = ?,
                        notification_id = ?,
                        type = ?
                    WHERE id_task = ?
                    `,
                    [
                        task.type == "task" ? task.idFolder ?? null : null,
                        task.title ? task.title.trim() : null,
                        task.content ? task.content.trim() : null,
                        task.icon ?? null,
                        task.startAt!,
                        task.type == "task" ? null : String(task.endAt ?? new Date()),
                        task.type == "task" ? task.archived ? 1 : 0 : null,
                        task.type == "event" ? task.remindBefore ?? 5 : null,
                        task.notificationId ?? "",
                        task.type ?? "task",
                        id,
                    ]
                );
            });

            await db.runAsync(`
                DELETE FROM sync_queue 
                WHERE id_entity = ?
                AND id_user = ?
                `,
                [
                    id,
                    idUser,
                ]
            );

            await db.runAsync(`
                    INSERT INTO sync_queue (
                        id,
                        id_user,
                        id_entity, 
                        entity_table, 
                        action
                    )
                    VALUES (?, ?, ?, ?, ?)
                    `,
                [
                    createId(),
                    idUser,
                    id,
                    SyncTable.TASK,
                    SyncAction.INSERT,
                ]
            );

            return true;
        }
        catch (e) {
            throw e;
        }
    }

    return {
        getTasks,
        getTasksByDate,
        getTasksCount,
        searchTasks,
        deleteTasks,
        toggleArchiveTasks,
        getTasksCountByDate,
        getTask,
        togglePinTask,
        moveTasks,
        markTasksDone,
        createTask,
        updateTaskNotificationId,
        updateTask,
    }
}
