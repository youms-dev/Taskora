import { IsOptional, IsString } from "class-validator";

export class PaginationDto {
    @IsString()
    @IsOptional()
    skip?: number;

    @IsString()
    @IsOptional()
    take?: number;
}