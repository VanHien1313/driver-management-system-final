import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DriverContractsService } from './driver-contracts.service';
import { CreateDriverContractDto } from './dto/create-driver-contract.dto';
import { UpdateDriverContractDto } from './dto/update-driver-contract.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('Driver Contracts')
@Controller('drivers/:driver_id/contracts')
export class DriverContractsController {
  constructor(private readonly driverContractsService: DriverContractsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.view')
  @Get()
  listContracts(@Param('driver_id', ParseIntPipe) driverId: number) {
    return this.driverContractsService.listContracts(driverId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.view')
  @Get(':contract_id')
  getContract(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('contract_id', ParseIntPipe) contractId: number
  ) {
    return this.driverContractsService.getContract(driverId, contractId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.update')
  @Post()
  createContract(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Body() body: CreateDriverContractDto,
    @Req() req
  ) {
    return this.driverContractsService.createContract(driverId, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.update')
  @Put(':contract_id')
  updateContract(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('contract_id', ParseIntPipe) contractId: number,
    @Body() body: UpdateDriverContractDto,
    @Req() req
  ) {
    return this.driverContractsService.updateContract(driverId, contractId, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('driver.delete')
  @Delete(':contract_id')
  @HttpCode(204)
  async deleteContract(
    @Param('driver_id', ParseIntPipe) driverId: number,
    @Param('contract_id', ParseIntPipe) contractId: number,
    @Req() req
  ) {
    await this.driverContractsService.softDeleteContract(driverId, contractId, req.user.id);
    return null;
  }
}
