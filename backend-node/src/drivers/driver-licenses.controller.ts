import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DriverLicensesService } from './driver-licenses.service';
import { CreateDriverLicenseDto } from './dto/create-driver-license.dto';
import { UpdateDriverLicenseDto } from './dto/update-driver-license.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('Driver Licenses')
@Controller('drivers/:driver_id/licenses')
export class DriverLicensesController {
  constructor(private readonly driverLicensesService: DriverLicensesService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.view')
  @Get()
  listLicenses(@Param('driver_id', ParseIntPipe) driverId: number) {
    return this.driverLicensesService.listLicenses(driverId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.view')
  @Get(':license_id')
  getLicense(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('license_id', ParseIntPipe) licenseId: number
  ) {
    return this.driverLicensesService.getLicense(driverId, licenseId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.update')
  @Post()
  createLicense(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Body() body: CreateDriverLicenseDto,
    @Req() req
  ) {
    return this.driverLicensesService.createLicense(driverId, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.update')
  @Put(':license_id')
  updateLicense(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('license_id', ParseIntPipe) licenseId: number,
    @Body() body: UpdateDriverLicenseDto,
    @Req() req
  ) {
    return this.driverLicensesService.updateLicense(driverId, licenseId, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.delete')
  @Delete(':license_id')
  @HttpCode(204)
  async deleteLicense(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('license_id', ParseIntPipe) licenseId: number,
    @Req() req
  ) {
    await this.driverLicensesService.softDeleteLicense(driverId, licenseId, req.user.id);
    return null;
  }
}
