import { Body, Controller, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { PushSettingDto } from './dto/push-setting.dto';
import { SettingService } from './setting.service';

@UseGuards(JwtAuthGard)
@Controller('setting')
export class SettingController {
  constructor(private readonly settingService: SettingService) { }

  @Patch("toggle-2fa")
  toggle2fa(@Req() req: any) {
    return this.settingService.toggle2Fa(req);
  }

  @Post("push")
  push(@Req() req: any, @Body() data: PushSettingDto) {
    return this.settingService.push(req.user, data);
  }
}
