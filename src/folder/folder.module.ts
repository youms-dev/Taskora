import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from 'src/auth/auth.module';
import { Folder } from 'src/database/entities/folder.entity';
import { SyncChanges } from 'src/database/entities/sync_changes.entity';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { JwtStrategy } from 'src/strategies/jwt.strategy';
import { FolderController } from './folder.controller';
import { FolderService } from './folder.service';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Folder, SyncChanges]),
  ],
  controllers: [FolderController],
  providers: [FolderService, JwtStrategy, JwtAuthGard],
})
export class FolderModule { }
