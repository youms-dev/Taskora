import { PickType } from "@nestjs/mapped-types";
import { PullFoldersDto } from "src/folder/dto/pull-folders.dto";

export class UpdateCursorDto extends PickType(PullFoldersDto, ["cursor"]) { }