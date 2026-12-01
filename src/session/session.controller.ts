import { Body, Controller, Delete, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { DeleteSessionDto } from './dto/delete.dto';
import { SessionService } from './session.service';
import { UpdateCursorDto } from './dto/update-cursor.dto';

@UseGuards(JwtAuthGard)
@Controller('session')
export class SessionController {
  constructor(private readonly sessionService: SessionService) { }

  @Delete("delete")
  delete(@Req() req: any, @Body() data: DeleteSessionDto) {
    return this.sessionService.delete(req, data);
  }

  @Post("list")
  getAll(@Req() req: any) {
    return this.sessionService.getSessions(req.user);
  }

  @Patch("update-cursor")
  updateCursor(@Req() req: any, @Body() data: UpdateCursorDto) {
    return this.sessionService.updateCursor(req, data);
  }
}
