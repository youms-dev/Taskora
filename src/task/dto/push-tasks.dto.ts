import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, ValidateNested } from "class-validator";
import { SyncAction } from "src/database/entities/sync_changes.entity";
import { TaskType } from "src/database/entities/task.entity";
import { FolderDto } from "src/folder/dto/push-folders.dto";

class TaskDto {
    @IsString()
    @IsNotEmpty()
    idTask: string;

    @IsString()
    @IsNotEmpty()
    idUser: string;

    @IsString()
    @IsOptional()
    idFolder?: string;

    @IsString()
    @IsOptional()
    title?: string;

    @IsString()
    @IsOptional()
    content?: string;

    @IsString()
    @IsOptional()
    icon?: string;

    @IsBoolean()
    @IsOptional()
    done?: boolean;

    @IsBoolean()
    @IsOptional()
    archived?: boolean;

    @IsString()
    @IsNotEmpty()
    startAt: string;

    @IsString()
    @IsOptional()
    endAt?: string;

    @IsEnum(TaskType)
    type: TaskType;

    @IsInt()
    @IsOptional()
    remindBefore?: number;

    @IsBoolean()
    @IsOptional()
    pinned?: boolean;

    @IsString()
    @IsNotEmpty()
    createdAt: string;

    @IsString()
    @IsNotEmpty()
    updatedAt: string;

    @IsOptional()
    @ValidateNested()
    @Type(() => FolderDto)
    folder?: FolderDto;
}

class TaskPushDto {
    @IsString()
    @IsNotEmpty()
    idEntity: string;

    @IsEnum(SyncAction)
    action: SyncAction;

    @IsOptional()
    @ValidateNested()
    @Type(() => TaskDto)
    task?: TaskDto;
}

export class PushTasksDto {
    @IsArray({
        message: "tasks must be an array",
    })
    @IsNotEmpty({
        message: "tasks cannot be empty",
    })
    @ValidateNested({ each: true })
    @Type(() => TaskPushDto)
    tasks: TaskPushDto[];
}