import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { DriverProfileUpdateRequestsService } from './driver-profile-update-requests.service';
import { ProfileUpdateRequestQueryDto } from './dto/profile-update-request-query.dto';
import { ApproveProfileUpdateRequestDto, RejectProfileUpdateRequestDto } from './dto/profile-update-action.dto';

@ApiTags('Drivers - Profile Update Requests')
@Controller('drivers/profile-update-requests')
export class DriverProfileUpdateRequestsController {
  constructor(
    private readonly profileUpdateRequestsService: DriverProfileUpdateRequestsService,
  ) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.manage')
  @Get()
  listProfileUpdateRequests(@Query() query: ProfileUpdateRequestQueryDto) {
    return this.profileUpdateRequestsService.listProfileUpdateRequests(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.manage')
  @Get(':id')
  getProfileUpdateRequestDetail(@Param('id', ParseIntPipe) id: number) {
    return this.profileUpdateRequestsService.getProfileUpdateRequestDetail(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.manage')
  @Post(':id/approve')
  approveProfileUpdateRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ApproveProfileUpdateRequestDto,
    @Req() req: { user: { id: number } },
  ) {
    return this.profileUpdateRequestsService.approveProfileUpdateRequest(
      id,
      req.user.id,
      body.response_note,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.manage')
  @Post(':id/reject')
  rejectProfileUpdateRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: RejectProfileUpdateRequestDto,
    @Req() req: { user: { id: number } },
  ) {
    return this.profileUpdateRequestsService.rejectProfileUpdateRequest(
      id,
      req.user.id,
      body.reason,
    );
  }
}
