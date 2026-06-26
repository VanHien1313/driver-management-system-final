import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DriversService } from './drivers.service';
import { DriverQueryDto } from './dto/driver-query.dto';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { LinkDriverUserDto } from './dto/link-driver-user.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('Drivers')
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.view')
  @Get()
  getDrivers(@Query() query: DriverQueryDto) {
    return this.driversService.listDrivers(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.view')
  @Get(':driver_id')
  getDriver(@Param('driver_id', ParseIntPipe) driverId: number) {
    return this.driversService.getDriverById(driverId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.create')
  @Post()
  createDriver(@Body() body: CreateDriverDto, @Req() req) {
    return this.driversService.createDriver(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.update')
  @Put(':driver_id')
  updateDriver(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Body() body: UpdateDriverDto,
    @Req() req
  ) {
    return this.driversService.updateDriver(driverId, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.delete')
  @Delete(':driver_id')
  @HttpCode(204)
  async deleteDriver(@Param('driver_id', ParseIntPipe) driverId: number, @Req() req) {
    await this.driversService.softDeleteDriver(driverId, req.user.id);
    return null;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.update')
  @Patch(':driver_id/link-user')
  linkUser(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Body() body: LinkDriverUserDto,
    @Req() req
  ) {
    const userId = body.user_id ?? null;
    return this.driversService.linkUser(driverId, userId, req.user.id);
  }
}
