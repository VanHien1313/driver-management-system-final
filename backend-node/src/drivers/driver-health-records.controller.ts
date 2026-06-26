import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DriverHealthRecordsService } from './driver-health-records.service';
import { CreateDriverHealthRecordDto } from './dto/create-driver-health-record.dto';
import { UpdateDriverHealthRecordDto } from './dto/update-driver-health-record.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('Driver Health Records')
@Controller('drivers/:driver_id/health-records')
export class DriverHealthRecordsController {
  constructor(private readonly driverHealthRecordsService: DriverHealthRecordsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.view')
  @Get()
  listHealthRecords(@Param('driver_id', ParseIntPipe) driverId: number) {
    return this.driverHealthRecordsService.listHealthRecords(driverId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.view')
  @Get(':record_id')
  getHealthRecord(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('record_id', ParseIntPipe) recordId: number
  ) {
    return this.driverHealthRecordsService.getHealthRecord(driverId, recordId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.update')
  @Post()
  createHealthRecord(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Body() body: CreateDriverHealthRecordDto,
    @Req() req
  ) {
    return this.driverHealthRecordsService.createHealthRecord(driverId, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.update')
  @Put(':record_id')
  updateHealthRecord(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('record_id', ParseIntPipe) recordId: number,
    @Body() body: UpdateDriverHealthRecordDto,
    @Req() req
  ) {
    return this.driverHealthRecordsService.updateHealthRecord(driverId, recordId, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.delete')
  @Delete(':record_id')
  @HttpCode(204)
  async deleteHealthRecord(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('record_id', ParseIntPipe) recordId: number,
    @Req() req
  ) {
    await this.driverHealthRecordsService.softDeleteHealthRecord(driverId, recordId, req.user.id);
    return null;
  }
}
