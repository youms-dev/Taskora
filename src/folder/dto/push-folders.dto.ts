import { Type } from "class-transformer";
import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, ValidateNested } from "class-validator";
import { SyncAction } from "src/database/entities/sync_changes.entity";

export class FolderDto {
    @IsString()
    @IsNotEmpty()
    idFolder: string;

    @IsString()
    @IsNotEmpty()
    idUser: string;

    @IsString()
    @IsNotEmpty()
    title: string;

    @IsString()
    @IsNotEmpty()
    createdAt: string;

    @IsString()
    @IsNotEmpty()
    updatedAt: string;
}

class FolderPushDto {
    @IsString()
    @IsNotEmpty()
    idEntity: string;

    @IsEnum(SyncAction)
    action: SyncAction;

    @IsOptional()
    @ValidateNested()
    @Type(() => FolderDto)
    folder?: FolderDto;
}

export class PushFoldersDto {
    @IsArray({
        message: "folders must be an array",
    })
    @IsNotEmpty({
        message: "folders cannot be empty",
    })
    @ValidateNested({ each: true })
    @Type(() => FolderPushDto)
    folders: FolderPushDto[];
}