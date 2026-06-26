import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Permissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { ReportsService } from './reports.service';
import { ReportsExportService } from './reports-export.service';
import { ReportsPdfExportService } from './reports-pdf-export.service';
import { AttendanceReportQueryDto } from './dto/attendance-report-query.dto';
import { PayrollReportQueryDto } from './dto/payroll-report-query.dto';
import { LeaveReportQueryDto } from './dto/leave-report-query.dto';
import { ViolationReportQueryDto } from './dto/violation-report-query.dto';
import { TrainingResultReportQueryDto } from './dto/training-result-report-query.dto';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly reportsExportService: ReportsExportService,
    private readonly reportsPdfExportService: ReportsPdfExportService
  ) {}

  @Permissions('report.view', 'attendance.view')
  @Get('attendance')
  getAttendanceReport(@Query() query: AttendanceReportQueryDto) {
    return this.reportsService.getAttendanceReport(query);
  }

  @Permissions('report.view', 'report.export', 'attendance.view')
  @Get('attendance/export')
  async exportAttendance(@Query() query: AttendanceReportQueryDto, @Res() res: Response) {
    return this.sendExport(res, await this.reportsExportService.exportAttendance(query));
  }

  @Permissions('report.view', 'report.export', 'attendance.view')
  @Get('attendance/export/pdf')
  async exportAttendancePdf(@Query() query: AttendanceReportQueryDto, @Res() res: Response) {
    return this.sendPdfExport(res, await this.reportsPdfExportService.exportAttendance(query));
  }

  @Permissions('report.view', 'payroll.view')
  @Get('payroll')
  getPayrollReport(@Query() query: PayrollReportQueryDto) {
    return this.reportsService.getPayrollReport(query);
  }

  @Permissions('report.view', 'report.export', 'payroll.view')
  @Get('payroll/export')
  async exportPayroll(@Query() query: PayrollReportQueryDto, @Res() res: Response) {
    return this.sendExport(res, await this.reportsExportService.exportPayroll(query));
  }

  @Permissions('report.view', 'report.export', 'payroll.view')
  @Get('payroll/export/pdf')
  async exportPayrollPdf(@Query() query: PayrollReportQueryDto, @Res() res: Response) {
    return this.sendPdfExport(res, await this.reportsPdfExportService.exportPayroll(query));
  }

  @Permissions('report.view', 'leave.view')
  @Get('leave')
  getLeaveReport(@Query() query: LeaveReportQueryDto) {
    return this.reportsService.getLeaveReport(query);
  }

  @Permissions('report.view', 'report.export', 'leave.view')
  @Get('leave/export')
  async exportLeave(@Query() query: LeaveReportQueryDto, @Res() res: Response) {
    return this.sendExport(res, await this.reportsExportService.exportLeave(query));
  }

  @Permissions('report.view', 'report.export', 'leave.view')
  @Get('leave/export/pdf')
  async exportLeavePdf(@Query() query: LeaveReportQueryDto, @Res() res: Response) {
    return this.sendPdfExport(res, await this.reportsPdfExportService.exportLeave(query));
  }

  @Permissions('report.view', 'violation.view')
  @Get('violations')
  getViolationReport(@Query() query: ViolationReportQueryDto) {
    return this.reportsService.getViolationReport(query);
  }

  @Permissions('report.view', 'report.export', 'violation.view')
  @Get('violations/export')
  async exportViolations(@Query() query: ViolationReportQueryDto, @Res() res: Response) {
    return this.sendExport(res, await this.reportsExportService.exportViolations(query));
  }

  @Permissions('report.view', 'report.export', 'violation.view')
  @Get('violations/export/pdf')
  async exportViolationsPdf(@Query() query: ViolationReportQueryDto, @Res() res: Response) {
    return this.sendPdfExport(res, await this.reportsPdfExportService.exportViolations(query));
  }

  @Permissions('report.view', 'training.view')
  @Get('training-results')
  getTrainingResultsReport(@Query() query: TrainingResultReportQueryDto) {
    return this.reportsService.getTrainingResultsReport(query);
  }

  @Permissions('report.view', 'report.export', 'training.view')
  @Get('training-results/export')
  async exportTrainingResults(@Query() query: TrainingResultReportQueryDto, @Res() res: Response) {
    return this.sendExport(res, await this.reportsExportService.exportTrainingResults(query));
  }

  @Permissions('report.view', 'report.export', 'training.view')
  @Get('training-results/export/pdf')
  async exportTrainingResultsPdf(@Query() query: TrainingResultReportQueryDto, @Res() res: Response) {
    return this.sendPdfExport(res, await this.reportsPdfExportService.exportTrainingResults(query));
  }

  private sendExport(res: Response, file: { filename: string; buffer: Buffer }) {
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    return res.send(file.buffer);
  }

  private sendPdfExport(res: Response, file: { filename: string; buffer: Buffer }) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    return res.send(file.buffer);
  }
}
