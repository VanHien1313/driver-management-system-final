import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreateDriverAssignmentDto } from './dto/create-driver-assignment.dto';
import { DriverAssignmentQueryDto } from './dto/driver-assignment-query.dto';
import { UpdateDriverAssignmentDto } from './dto/update-driver-assignment.dto';
import { DriverAssignmentsService } from './driver-assignments.service';

@ApiTags('Driver Assignments')
@Controller('driver-assignments')
export class DriverAssignmentsController {
  constructor(private readonly driverAssignmentsService: DriverAssignmentsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.view')
  @Get()
  listDriverAssignments(@Query() query: DriverAssignmentQueryDto) {
    return this.driverAssignmentsService.listDriverAssignments(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.view')
  @Get(':id')
  getDriverAssignment(@Param('id', ParseIntPipe) id: number) {
    return this.driverAssignmentsService.getDriverAssignment(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.manage')
  @Post()
  createDriverAssignment(
    @Body() body: CreateDriverAssignmentDto,
    @Req() req: { user: { id: number } }
  ) {
    return this.driverAssignmentsService.createDriverAssignment(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.manage')
  @Put(':id')
  updateDriverAssignment(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateDriverAssignmentDto
  ) {
    return this.driverAssignmentsService.updateDriverAssignment(id, body);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('schedule.manage')
  @Delete(':id')
  @HttpCode(204)
  async deleteDriverAssignment(@Param('id', ParseIntPipe) id: number) {
    await this.driverAssignmentsService.softDeleteDriverAssignment(id);
    return null;
  }
}
