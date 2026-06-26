import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { AttendanceQueryDto } from './dto/attendance-query.dto';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { UpsertAttendanceDto } from './dto/upsert-attendance.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('Attendance')
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('attendance.view')
  @Get()
  listAttendance(@Query() query: AttendanceQueryDto) {
    return this.attendanceService.listAttendance(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('attendance.view')
  @Get(':id')
  getAttendance(@Param('id') id: string) {
    return this.attendanceService.getAttendanceById(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('attendance.manage')
  @Post()
  createAttendance(@Body() body: CreateAttendanceDto, @Req() req) {
    return this.attendanceService.createAttendance(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('attendance.manage')
  @Put(':id')
  updateAttendance(@Param('id') id: string, @Body() body: UpdateAttendanceDto, @Req() req) {
    return this.attendanceService.updateAttendance(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('attendance.manage')
  @Delete(':id')
  @HttpCode(204)
  async deleteAttendance(@Param('id') id: string) {
    await this.attendanceService.softDeleteAttendance(id);
    return null;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('attendance.manage')
  @Post('upsert')
  upsertAttendance(@Body() body: UpsertAttendanceDto, @Req() req) {
    return this.attendanceService.upsertAttendance(body, req.user.id);
  }
}
