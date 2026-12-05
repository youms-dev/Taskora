import { Injectable } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { InjectRepository } from "@nestjs/typeorm";
import { Task } from "src/database/entities/task.entity";
import { Repository } from "typeorm";

@Injectable()
export class PingService {
    constructor(@InjectRepository(Task) private taskRepo: Repository<Task>) { }

    @Cron("0 0 0 */6 * *")
    async handleCron() {
        await this.taskRepo.find();
    }
}