import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PayrollPeriodsService } from './periods.service';
import { PayrollPeriodQueryDto } from './dto/payroll-period-query.dto';
import { CreatePayrollPeriodDto } from './dto/create-payroll-period.dto';
import { UpdatePayrollPeriodDto } from './dto/update-payroll-period.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Payroll Periods')
@Controller('payroll/periods')
export class PayrollPeriodsController {
  constructor(private readonly payrollPeriodsService: PayrollPeriodsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.view')
  @Get()
  listPeriods(@Query() query: PayrollPeriodQueryDto) {
    return this.payrollPeriodsService.listPeriods(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.view')
  @Get(':id')
  getPeriod(@Param('id', ParseIntPipe) id: number) {
    return this.payrollPeriodsService.getPeriodById(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.create')
  @Post()
  createPeriod(@Body() body: CreatePayrollPeriodDto, @Req() req) {
    return this.payrollPeriodsService.createPeriod(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.create')
  @Put(':id')
  updatePeriod(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdatePayrollPeriodDto,
    @Req() req
  ) {
    return this.payrollPeriodsService.updatePeriod(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.create')
  @Delete(':id')
  @HttpCode(204)
  async deletePeriod(@Param('id', ParseIntPipe) id: number) {
    await this.payrollPeriodsService.deletePeriod(id);
    return null;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.approve')
  @Post(':id/close')
  closePeriod(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.payrollPeriodsService.closePeriod(id, req.user.id);
  }
}
