import { Body, Controller, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { SyncTasksDto } from './dto/sync-tasks.dto';
import { TaskService } from './task.service';

@UseGuards(JwtAuthGard)
@Controller('task')
export class TaskController {
    constructor(private readonly service: TaskService) { }

    @Post("pull")
    async pullTasks(@Query() query: Omit<SyncTasksDto, "cursor">, @Req() req: any, @Body() data: Pick<SyncTasksDto, "cursor">) {
        return this.service.pullTasks(req.user, query, data.cursor);
    }
}
