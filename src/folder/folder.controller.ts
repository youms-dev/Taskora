import { Body, Controller, Post, Query, Req, UseGuards } from '@nestjs/common';
import { FolderService } from './folder.service';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { SyncDto } from './dto/sync.dto';

@UseGuards(JwtAuthGard)
@Controller('folder')
export class FolderController {
  constructor(private readonly folderService: FolderService) { }

  @Post("pull")
  syncFolder(@Query() query: Omit<SyncDto, "cursor">, @Body() body: Pick<SyncDto, "cursor">, @Req() req: any) {
    return this.folderService.pullFolders(req.user, query, body.cursor);
  }
}
