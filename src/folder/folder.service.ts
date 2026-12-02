import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Folder } from 'src/database/entities/folder.entity';
import { EntityTable, SyncAction, SyncChanges } from 'src/database/entities/sync_changes.entity';
import { User } from 'src/database/entities/user.entity';
import { DataSource, MoreThan, Repository } from 'typeorm';
import { PullFoldersDto } from './dto/pull-folders.dto';
import { PushFoldersDto } from './dto/push-folders.dto';

@Injectable()
export class FolderService {
    constructor(
        @InjectRepository(Folder) private folderRepo: Repository<Folder>,
        @InjectRepository(SyncChanges) private syncRepo: Repository<SyncChanges>,
        @InjectDataSource()
        private dataSource: DataSource,
    ) { }

    async pullFolders(user: User, query: Omit<PullFoldersDto, "cursor">, cursor: number) {
        if (!user) {
            throw new NotFoundException("User not found!");
        }

        const data = await this.syncRepo.find({
            where: {
                user: {
                    idUser: user.idUser,
                },
                entity_table: EntityTable.FOLDER,
                cursor: MoreThan(cursor),
            },
            skip: +query.skip,
            take: +query.take,
            order: {
                cursor: "ASC",
            }
        });

        const folders: (Folder & {
            idUser: string;
        })[] = [];

        if (data.length > 0) {
            await Promise.all(data.map(async (e) => {
                if (e.action == SyncAction.INSERT) {
                    const folder = await this.folderRepo.findOne({
                        where: {
                            user: {
                                idUser: user.idUser,
                            },
                            idFolder: e.idEntity,
                        },
                    });

                    if (folder) {
                        folders.push({
                            ...folder,
                            idUser: user.idUser,
                        });
                    }
                }
            }));
        }

        return data.map(e => {
            const folder = folders.find(f => f.idFolder == e.idEntity) ?? null;

            return ({
                ...e,
                idUser: user.idUser,
                folder,
            });
        });
    }

    async pushFolders({ folders }: PushFoldersDto, user: User) {
        if (!user) {
            throw new NotFoundException("User not found!");
        }

        if (folders.length == 0) {
            return true;
        }

        try {
            for (const folder of folders) {
                await this.dataSource.transaction(async () => {
                    if (folder.action == SyncAction.DELETE) {
                        await this.folderRepo.delete({
                            idFolder: folder.idEntity,
                        });

                        await this.syncRepo.save({
                            user,
                            idEntity: folder.idEntity,
                            entity_table: EntityTable.FOLDER,
                            action: SyncAction.DELETE,
                        });
                    }
                    else if (folder.folder) {
                        await this.folderRepo.save({
                            ...folder.folder,
                            user,
                            createdAt: new Date(folder.folder.createdAt),
                            updatedAt: new Date(folder.folder.updatedAt),
                        });

                        await this.syncRepo.save({
                            user,
                            idEntity: folder.idEntity,
                            entity_table: EntityTable.FOLDER,
                            action: SyncAction.INSERT,
                        });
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
