import { FolderType } from "./folder";

export type TaskType = {
    idTask: string;
    idFolder?: string | null;
    idUser: string;
    title?: string | null;
    icon?: string | null;
    content?: string | null;
    done?: boolean | null;
    archived?: boolean | null;
    startAt: number;
    endAt?: Date | null;
    type: "event" | "task";
    pinned?: boolean | null;
    remindBefore?: number | null;
    notificationId: string;
    createdAt: Date;
    updatedAt: Date;
}

export type TaskTypeSync = {
    cursor: number;
} & Omit<TaskType, "notificationId"> & {
    folder: FolderType | null;
};

export type SQLiteTaskType = {
    id_task: string;
    id_folder?: string | null;
    id_user: string;
    title?: string | null;
    icon?: string | null;
    content?: string | null;
    done?: number | null;
    archived: number;
    start_at: number;
    end_at?: Date | null;
    type: "event" | "task";
    pinned?: number;
    remind_before?: number | null;
    notification_id: string;
    created_at: Date;
    updated_at: Date;
}