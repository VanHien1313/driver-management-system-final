import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { MeService } from './me.service';
import { CreateMyLeaveRequestDto } from './dto/create-my-leave-request.dto';
import { MeAttendanceQueryDto } from './dto/me-attendance-query.dto';
import { MeLeaveQueryDto } from './dto/me-leave-query.dto';
import { MePayrollQueryDto } from './dto/me-payroll-query.dto';
import { MeScheduleQueryDto } from './dto/me-schedule-query.dto';
import { MeTrainingResultQueryDto } from './dto/me-training-result-query.dto';
import { MeViolationQueryDto } from './dto/me-violation-query.dto';
import { UpdateMyLeaveRequestDto } from './dto/update-my-leave-request.dto';
import { AppealMyViolationDto } from './dto/appeal-my-violation.dto';
import { CreateProfileUpdateRequestDto } from './dto/create-profile-update-request.dto';
import { MeProfileUpdateQueryDto } from './dto/me-profile-update-query.dto';
import { MeNotificationQueryDto } from './dto/me-notification-query.dto';

@ApiTags('Me')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me')
export class MeController {
  constructor(private readonly meService: MeService) {}

  @Get('profile')
  getProfile(@Req() req: { user: { id: number } }) {
    return this.meService.getProfile(req.user.id);
  }

  @Get('attendance')
  getMyAttendance(
    @Req() req: { user: { id: number } },
    @Query() query: MeAttendanceQueryDto
  ) {
    return this.meService.getMyAttendance(req.user.id, query);
  }

  @Get('schedule')
  getMySchedule(
    @Req() req: { user: { id: number } },
    @Query() query: MeScheduleQueryDto
  ) {
    return this.meService.getMySchedule(req.user.id, query);
  }

  @Get('schedule/:id')
  getMyScheduleDetail(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number
  ) {
    return this.meService.getMyScheduleDetail(req.user.id, id);
  }

  @Get('payrolls')
  getMyPayrolls(
    @Req() req: { user: { id: number } },
    @Query() query: MePayrollQueryDto
  ) {
    return this.meService.getMyPayrolls(req.user.id, query);
  }

  @Get('payrolls/:id')
  getMyPayrollDetail(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number
  ) {
    return this.meService.getMyPayrollDetail(req.user.id, id);
  }

  @Get('payrolls/:id/payslip.pdf')
  async getMyPayslipPdf(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response
  ) {
    const file = await this.meService.getMyPayslipPdf(req.user.id, id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    return res.send(file.buffer);
  }

  @Get('leave-requests')
  getMyLeaveRequests(
    @Req() req: { user: { id: number } },
    @Query() query: MeLeaveQueryDto
  ) {
    return this.meService.getMyLeaveRequests(req.user.id, query);
  }

  @Post('leave-requests')
  createMyLeaveRequest(
    @Req() req: { user: { id: number } },
    @Body() body: CreateMyLeaveRequestDto
  ) {
    return this.meService.createMyLeaveRequest(req.user.id, body);
  }

  @Put('leave-requests/:id')
  updateMyLeaveRequest(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateMyLeaveRequestDto
  ) {
    return this.meService.updateMyLeaveRequest(req.user.id, id, body);
  }

  @Delete('leave-requests/:id')
  @HttpCode(204)
  async deleteMyLeaveRequest(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number
  ) {
    await this.meService.deleteMyLeaveRequest(req.user.id, id);
    return null;
  }

  @Get('training-results')
  getMyTrainingResults(
    @Req() req: { user: { id: number } },
    @Query() query: MeTrainingResultQueryDto
  ) {
    return this.meService.getMyTrainingResults(req.user.id, query);
  }

  @Get('violations')
  getMyViolations(
    @Req() req: { user: { id: number } },
    @Query() query: MeViolationQueryDto
  ) {
    return this.meService.getMyViolations(req.user.id, query);
  }

  @Post('violations/:id/appeal')
  appealMyViolation(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AppealMyViolationDto
  ) {
    return this.meService.appealMyViolation(req.user.id, id, body);
  }

  @Get('profile-update-requests')
  getMyProfileUpdateRequests(
    @Req() req: { user: { id: number } },
    @Query() query: MeProfileUpdateQueryDto
  ) {
    return this.meService.getMyProfileUpdateRequests(req.user.id, query);
  }

  @Post('profile-update-requests')
  createMyProfileUpdateRequest(
    @Req() req: { user: { id: number } },
    @Body() body: CreateProfileUpdateRequestDto
  ) {
    return this.meService.createMyProfileUpdateRequest(req.user.id, body);
  }

  @Get('profile-update-requests/:id')
  getMyProfileUpdateRequestDetail(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number
  ) {
    return this.meService.getMyProfileUpdateRequestDetail(req.user.id, id);
  }

  @Post('profile-update-requests/:id/cancel')
  @HttpCode(200)
  cancelMyProfileUpdateRequest(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number
  ) {
    return this.meService.cancelMyProfileUpdateRequest(req.user.id, id);
  }

  @Get('notifications')
  getMyNotifications(
    @Req() req: { user: { id: number } },
    @Query() query: MeNotificationQueryDto
  ) {
    return this.meService.getMyNotifications(req.user.id, query);
  }

  @Get('notifications/unread-count')
  getMyUnreadNotificationCount(
    @Req() req: { user: { id: number } }
  ) {
    return this.meService.getMyUnreadNotificationCount(req.user.id);
  }

  @Post('notifications/:id/read')
  @HttpCode(200)
  markMyNotificationAsRead(
    @Req() req: { user: { id: number } },
    @Param('id') id: string
  ) {
    return this.meService.markMyNotificationAsRead(req.user.id, id);
  }

  @Post('notifications/read-all')
  @HttpCode(200)
  markAllMyNotificationsAsRead(
    @Req() req: { user: { id: number } }
  ) {
    return this.meService.markAllMyNotificationsAsRead(req.user.id);
  }
}
