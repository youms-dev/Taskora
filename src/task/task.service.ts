import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Folder } from 'src/database/entities/folder.entity';
import { EntityTable, SyncAction, SyncChanges } from 'src/database/entities/sync_changes.entity';
import { Task, TaskType } from 'src/database/entities/task.entity';
import { User } from 'src/database/entities/user.entity';
import { DataSource, MoreThan, Repository } from 'typeorm';
import { PullTasksDto } from './dto/pull-tasks.dto';
import { PushTasksDto } from './dto/push-tasks.dto';

@Injectable()
export class TaskService {
    constructor(
        @InjectRepository(Task) private taskRepo: Repository<Task>,
        @InjectRepository(SyncChanges) private syncRepo: Repository<SyncChanges>,
        @InjectRepository(Folder) private folderRepo: Repository<Folder>,
        @InjectDataSource() private dataSource: DataSource,
    ) { }

    async pullTasks(user: User, query: Omit<PullTasksDto, "cursor">, cursor: number) {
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
            order: {
                cursor: "ASC",
            }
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
                idUser: user.idUser,
                task,
            });
        });
    }

    async pushTasks({ tasks }: PushTasksDto, user: User) {
        if (!user) {
            throw new NotFoundException("User not found!");
        }

        if (tasks.length == 0) {
            return true;
        }

        try {
            for (const task of tasks) {
                await this.dataSource.transaction(async () => {
                    if (task.action == SyncAction.DELETE) {
                        await this.taskRepo.delete({
                            idTask: task.idEntity,
                        });

                        await this.syncRepo.save({
                            user,
                            idEntity: task.idEntity,
                            entity_table: EntityTable.TASK,
                            action: SyncAction.DELETE,
                        });
                    }
                    else if (task.task) {
                        const item = task.task;
                        const taskBase = {
                            ...item,
                            user,
                            archived: item.type == TaskType.TASK ? Boolean(item.archived) : null,
                            pinned: item.type == TaskType.TASK ? Boolean(item.pinned && !item.archived) : null,
                            done: item.type == TaskType.TASK ? Boolean(item.done) : null,
                            startAt: new Date(item.startAt).getTime(),
                            endAt: item.type == TaskType.EVENT ? new Date(item.endAt ?? new Date()) : null,
                            remindBefore: item.type == TaskType.EVENT ? (item.remindBefore ?? 5) : null,
                            createdAt: new Date(item.createdAt),
                            updatedAt: new Date(item.updatedAt),
                        }

                        if (item.idFolder) {
                            const folder = await this.folderRepo.findOne({
                                where: {
                                    idFolder: item.idFolder,
                                },
                            });

                            if (folder) {
                                await this.taskRepo.save({
                                    ...taskBase,
                                    folder,
                                });
                            }
                            else if (item.folder) {
                                const newFolder = await this.folderRepo.save({
                                    ...item.folder,
                                    user,
                                    createdAt: new Date(item.folder.createdAt),
                                    updatedAt: new Date(item.folder.updatedAt),
                                });

                                await this.taskRepo.save({
                                    ...taskBase,
                                    folder: newFolder,
                                });

                                await this.syncRepo.save({
                                    user,
                                    idEntity: newFolder.idFolder,
                                    entity_table: EntityTable.FOLDER,
                                    action: SyncAction.INSERT,
                                });

                                await this.syncRepo.save({
                                    user,
                                    idEntity: task.idEntity,
                                    entity_table: EntityTable.TASK,
                                    action: SyncAction.INSERT,
                                });
                            }
                        }
                        else {
                            await this.taskRepo.save({
                                ...taskBase,
                            });

                            await this.syncRepo.save({
                                user,
                                idEntity: task.idEntity,
                                entity_table: EntityTable.TASK,
                                action: SyncAction.INSERT,
                            });
                        }
                    }
                });
            }

            return true;
        }
        catch (e) {
            console.log("Error :", e);
            throw new InternalServerErrorException("An error occurred!");
        }
    }
}
