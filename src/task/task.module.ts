import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from 'src/auth/auth.module';
import { Folder } from 'src/database/entities/folder.entity';
import { SyncChanges } from 'src/database/entities/sync_changes.entity';
import { Task } from 'src/database/entities/task.entity';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { JwtStrategy } from 'src/strategies/jwt.strategy';
import { TaskController } from './task.controller';
import { TaskService } from './task.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Task,
      SyncChanges,
      Folder,
    ]),
    AuthModule,
  ],
  controllers: [TaskController],
  providers: [TaskService, JwtStrategy, JwtAuthGard],
})
export class TaskModule { }
