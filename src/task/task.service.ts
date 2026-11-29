import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Task } from 'src/database/entities/task.entity';
import { User } from 'src/database/entities/user.entity';
import { Repository } from 'typeorm';
import { PaginationDto } from './dto/pagination.dto';

@Injectable()
export class TaskService {
    constructor(@InjectRepository(Task) private repo: Repository<Task>) { }

    async find({ skip, take }: PaginationDto, user: User) {
        if (!user) throw new NotFoundException("User not found");

        return await this.repo.find({
            skip: skip ? +skip : undefined,
            take: take ? +take : undefined,
            order: {
                updatedAt: "desc",
            },
            relations: {
                user: true,
            },
            where: {
                user: {
                    idUser: user.idUser,
                }
            }
        });
    }
}
