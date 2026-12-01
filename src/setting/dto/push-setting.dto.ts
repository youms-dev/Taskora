import { IsBoolean, IsOptional, IsString, ValidateIf } from "class-validator";

export class PushSettingDto {
    @ValidateIf((_, value) => value == "en" || value == "fr")
    @IsString()
    @IsOptional()
    language?: string | null;

    @IsBoolean()
    @IsOptional()
    confirmBeforeDelete: boolean;

    @IsBoolean()
    @IsOptional()
    autoSync: boolean;
}