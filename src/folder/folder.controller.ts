import { Body, Controller, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { PullFoldersDto } from './dto/pull-folders.dto';
import { PushFoldersDto } from './dto/push-folders.dto';
import { FolderService } from './folder.service';

@UseGuards(JwtAuthGard)
@Controller('folder')
export class FolderController {
  constructor(private readonly folderService: FolderService) { }

  @Post("pull")
  pullFolder(@Query() query: Omit<PullFoldersDto, "cursor">, @Body() body: Pick<PullFoldersDto, "cursor">, @Req() req: any) {
    return this.folderService.pullFolders(req.user, query, body.cursor);
  }

  @Post("push")
  pushFolder(@Body() data: PushFoldersDto, @Req() req: any) {
    return this.folderService.pushFolders(data, req.user);
  }
}
