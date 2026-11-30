import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Folder } from 'src/database/entities/folder.entity';
import { EntityTable, SyncAction, SyncChanges } from 'src/database/entities/sync_changes.entity';
import { User } from 'src/database/entities/user.entity';
import { MoreThan, Repository } from 'typeorm';
import { SyncFoldersDto } from './dto/sync-folders.dto';

@Injectable()
export class FolderService {
    constructor(
        @InjectRepository(Folder) private folderRepo: Repository<Folder>,
        @InjectRepository(SyncChanges) private syncRepo: Repository<SyncChanges>,
    ) { }

    async pullFolders(user: User, query: Omit<SyncFoldersDto, "cursor">, cursor: number) {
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
                folder,
            });
        });
    }
}
