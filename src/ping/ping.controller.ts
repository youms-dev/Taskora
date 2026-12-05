import { Controller, UseGuards } from '@nestjs/common';
import { PingService } from './ping.service';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';

@UseGuards(JwtAuthGard)
@Controller('ping')
export class PingController {
  constructor(private readonly service: PingService) { }
}
