import { Controller, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGard } from 'src/guards/jwt-auth.guard';
import { PaginationDto } from './dto/pagination.dto';
import { TaskService } from './task.service';

@UseGuards(JwtAuthGard)
@Controller('task')
export class TaskController {
    constructor(private readonly service: TaskService) { }

    @Post("list")
    tasks(@Query() { skip, take }: PaginationDto, @Req() req: any) {
        return this.service.find({ skip, take }, req.user);
    }
}
