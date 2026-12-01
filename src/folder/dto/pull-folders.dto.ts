import { IsInt, IsNotEmpty, IsString } from "class-validator";

export class PullFoldersDto {
    @IsInt({
        message: "cursor must be a number",
    })
    cursor: number;

    @IsString({
        message: "skip must be a string",
    })
    @IsNotEmpty({
        message: "skip cannot be empty",
    })
    skip: string;

    @IsString({
        message: "take must be a string",
    })
    @IsNotEmpty({
        message: "take cannot be empty",
    })
    take: string;
}