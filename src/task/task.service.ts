import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Folder } from 'src/database/entities/folder.entity';
import { EntityTable, SyncAction, SyncChanges } from 'src/database/entities/sync_changes.entity';
import { Task } from 'src/database/entities/task.entity';
import { User } from 'src/database/entities/user.entity';
import { MoreThan, Repository } from 'typeorm';
import { SyncTasksDto } from './dto/sync-tasks.dto';

@Injectable()
export class TaskService {
    constructor(
        @InjectRepository(Task) private taskRepo: Repository<Task>,
        @InjectRepository(SyncChanges) private syncRepo: Repository<SyncChanges>,
    ) { }

    async pullTasks(user: User, query: Omit<SyncTasksDto, "cursor">, cursor: number) {
        if (!user) {
            throw new NotFoundException("User not found!");
        }

        const data = await this.syncRepo.find({
            where: {
                user: {
                    idUser: user.idUser,
                },
                entity_table: EntityTable.TASK,
                cursor: MoreThan(cursor),
            },
            skip: +query.skip,
            take: +query.take,
        });

        const tasks: (Omit<Task, "folder"> & {
            idUser: string;
            folder: (Folder & {
                idUser: string;
            }) | null;
        })[] = [];

        if (data.length > 0) {
            await Promise.all(data.map(async (e) => {
                if (e.action == SyncAction.INSERT) {
                    const task = await this.taskRepo.findOne({
                        where: {
                            user: {
                                idUser: user.idUser,
                            },
                            idTask: e.idEntity,
                        },
                        relations: {
                            folder: true,
                        },
                    });

                    if (task) {
                        tasks.push({
                            ...task,
                            idUser: user.idUser,
                            folder: task.folder ? {
                                ...task.folder,
                                idUser: user.idUser,
                            } : null,
                        });
                    }
                }
            }));
        }

        return data.map(e => {
            const task = tasks.find(f => f.idTask == e.idEntity) ?? null;

            return ({
                ...e,
                task,
            });
        });
    }
}
