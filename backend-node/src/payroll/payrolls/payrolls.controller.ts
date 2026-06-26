import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PayrollsService } from './payrolls.service';
import { PayrollQueryDto } from './dto/payroll-query.dto';
import { ApprovePayrollDto } from './dto/approve-payroll.dto';
import { RejectPayrollDto } from './dto/reject-payroll.dto';
import { MarkPaidPayrollDto } from './dto/mark-paid-payroll.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Payrolls')
@Controller()
export class PayrollsController {
  constructor(private readonly payrollsService: PayrollsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.calculate')
  @Post('payroll/periods/:period_id/generate')
  generatePayroll(@Param('period_id', ParseIntPipe) periodId: number, @Req() req) {
    return this.payrollsService.generatePayroll(periodId, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.view')
  @Get('payroll/periods/:period_id/summary')
  getPayrollSummary(@Param('period_id', ParseIntPipe) periodId: number) {
    return this.payrollsService.getPayrollSummary(periodId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.view')
  @Get('payrolls')
  listPayrolls(@Query() query: PayrollQueryDto) {
    return this.payrollsService.listPayrolls(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.approve')
  @Post('payrolls/:id/approve')
  approvePayroll(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ApprovePayrollDto,
    @Req() req
  ) {
    return this.payrollsService.approvePayroll(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.approve')
  @Post('payrolls/:id/reject')
  rejectPayroll(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: RejectPayrollDto,
    @Req() req
  ) {
    return this.payrollsService.rejectPayroll(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.pay')
  @Post('payrolls/:id/mark-paid')
  markPayrollPaid(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: MarkPaidPayrollDto,
    @Req() req
  ) {
    return this.payrollsService.markPayrollPaid(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.view')
  @Get('payrolls/:id/audit')
  getPayrollAudit(@Param('id', ParseIntPipe) id: number) {
    return this.payrollsService.getPayrollAudit(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.view')
  @Get('payrolls/:id')
  getPayroll(@Param('id', ParseIntPipe) id: number) {
    return this.payrollsService.getPayrollById(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('payroll.view')
  @Get('payrolls/:id/items')
  getPayrollItems(@Param('id', ParseIntPipe) id: number) {
    return this.payrollsService.getPayrollItems(id);
  }
}
