import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { LeaveRequestsService } from './leave-requests.service';
import { LeaveRequestQueryDto } from './dto/leave-request-query.dto';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { UpdateLeaveRequestDto } from './dto/update-leave-request.dto';
import { ApproveLeaveRequestDto } from './dto/approve-leave-request.dto';
import { RejectLeaveRequestDto } from './dto/reject-leave-request.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('Leave Requests')
@Controller('leave-requests')
export class LeaveRequestsController {
  constructor(private readonly leaveRequestsService: LeaveRequestsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('leave.view')
  @Get()
  listLeaveRequests(@Query() query: LeaveRequestQueryDto) {
    return this.leaveRequestsService.listLeaveRequests(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('leave.view')
  @Get(':id')
  getLeaveRequest(@Param('id', ParseIntPipe) id: number) {
    return this.leaveRequestsService.getLeaveRequest(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('leave.manage')
  @Post()
  createLeaveRequest(@Body() body: CreateLeaveRequestDto, @Req() req) {
    return this.leaveRequestsService.createLeaveRequest(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('leave.manage')
  @Put(':id')
  updateLeaveRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateLeaveRequestDto,
    @Req() req
  ) {
    return this.leaveRequestsService.updateLeaveRequest(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('leave.manage')
  @Delete(':id')
  @HttpCode(204)
  async deleteLeaveRequest(@Param('id', ParseIntPipe) id: number, @Req() req) {
    await this.leaveRequestsService.softDeleteLeaveRequest(id, req.user.id);
    return null;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('leave.approve')
  @Post(':id/approve')
  approveLeaveRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ApproveLeaveRequestDto,
    @Req() req
  ) {
    return this.leaveRequestsService.approveLeaveRequest(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('leave.approve')
  @Post(':id/reject')
  rejectLeaveRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: RejectLeaveRequestDto,
    @Req() req
  ) {
    return this.leaveRequestsService.rejectLeaveRequest(id, body, req.user.id);
  }
}
