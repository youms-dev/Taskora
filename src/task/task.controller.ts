import { Body, Controller, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { PullTasksDto } from './dto/pull-tasks.dto';
import { PushTasksDto } from './dto/push-tasks.dto';
import { TaskService } from './task.service';

@UseGuards(JwtAuthGard)
@Controller('task')
export class TaskController {
    constructor(private readonly service: TaskService) { }

    @Post("pull")
    async pullTasks(@Query() query: Omit<PullTasksDto, "cursor">, @Req() req: any, @Body() data: Pick<PullTasksDto, "cursor">) {
        return this.service.pullTasks(req.user, query, data.cursor);
    }

    @Post("push")
    async pushTasks(@Req() req: any, @Body() data: PushTasksDto) {
        return this.service.pushTasks(data, req.user);
    }
}
