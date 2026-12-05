import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "src/auth/auth.module";
import { Task } from "src/database/entities/task.entity";
import { JwtAuthGard } from "src/guards/jwt-auth.guard";
import { JwtStrategy } from "src/strategies/jwt.strategy";
import { PingController } from "./ping.controller";
import { PingService } from "./ping.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([Task]),
    AuthModule,
  ],
  controllers: [PingController],
  providers: [PingService, JwtAuthGard, JwtStrategy],
})
export class PingModule { }
