import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreateWorkShiftDto } from './dto/create-work-shift.dto';
import { UpdateWorkShiftDto } from './dto/update-work-shift.dto';
import { WorkShiftQueryDto } from './dto/work-shift-query.dto';
import { WorkShiftsService } from './work-shifts.service';

@ApiTags('Work Shifts')
@Controller('work-shifts')
export class WorkShiftsController {
  constructor(private readonly workShiftsService: WorkShiftsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.view')
  @Get()
  listWorkShifts(@Query() query: WorkShiftQueryDto) {
    return this.workShiftsService.listWorkShifts(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.view')
  @Get(':id')
  getWorkShift(@Param('id', ParseIntPipe) id: number) {
    return this.workShiftsService.getWorkShift(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.manage')
  @Post()
  createWorkShift(@Body() body: CreateWorkShiftDto) {
    return this.workShiftsService.createWorkShift(body);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.manage')
  @Put(':id')
  updateWorkShift(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateWorkShiftDto
  ) {
    return this.workShiftsService.updateWorkShift(id, body);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.manage')
  @Delete(':id')
  @HttpCode(204)
  async deleteWorkShift(@Param('id', ParseIntPipe) id: number) {
    await this.workShiftsService.softDeleteWorkShift(id);
    return null;
  }
}
