import {
  HttpException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import ExcelJS from 'exceljs';
import { buildErrorResponse } from '../common/utils/error-response';
import { ReportsService } from './reports.service';
import { AttendanceReportQueryDto } from './dto/attendance-report-query.dto';
import { PayrollReportQueryDto } from './dto/payroll-report-query.dto';
import { LeaveReportQueryDto } from './dto/leave-report-query.dto';
import { ViolationReportQueryDto } from './dto/violation-report-query.dto';
import { TrainingResultReportQueryDto } from './dto/training-result-report-query.dto';
import { ReportResponseDto } from './dto/report-response.dto';

const MAX_EXPORT_ROWS = 10000;

type ExportFile = {
  filename: string;
  buffer: Buffer;
};

type ExportColumn = {
  header: string;
  key: string;
  width: number;
  numFmt?: string;
};

type ReportData = ReportResponseDto<Record<string, number>, Record<string, unknown>>;

const ATTENDANCE_COLUMNS: ExportColumn[] = [
  { header: 'ID', key: 'id', width: 16 },
  { header: 'Driver ID', key: 'driver_id', width: 12 },
  { header: 'Work Date', key: 'work_date', width: 14 },
  { header: 'Status', key: 'status', width: 14 },
  { header: 'Check In', key: 'check_in', width: 12 },
  { header: 'Check Out', key: 'check_out', width: 12 },
  { header: 'Total Hours', key: 'total_hours', width: 14 },
  { header: 'Overtime Hours', key: 'overtime_hours', width: 16 },
  { header: 'Trip Count', key: 'trip_count', width: 12 },
  { header: 'Source', key: 'check_in_source', width: 14 },
  { header: 'Note', key: 'note', width: 28 },
];

const PAYROLL_COLUMNS: ExportColumn[] = [
  { header: 'ID', key: 'id', width: 12 },
  { header: 'Driver ID', key: 'driver_id', width: 12 },
  { header: 'Period ID', key: 'period_id', width: 12 },
  { header: 'Status', key: 'status', width: 14 },
  { header: 'Gross Salary', key: 'gross_salary', width: 18, numFmt: '#,##0' },
  { header: 'Net Salary', key: 'net_salary', width: 18, numFmt: '#,##0' },
  { header: 'Approved At', key: 'approved_at', width: 25 },
  { header: 'Paid At', key: 'paid_at', width: 25 },
];

const LEAVE_COLUMNS: ExportColumn[] = [
  { header: 'ID', key: 'id', width: 12 },
  { header: 'Driver ID', key: 'driver_id', width: 12 },
  { header: 'Leave Type', key: 'leave_type', width: 16 },
  { header: 'Start Date', key: 'start_date', width: 14 },
  { header: 'End Date', key: 'end_date', width: 14 },
  { header: 'Leave Days', key: 'leave_days', width: 12 },
  { header: 'Reason', key: 'reason', width: 30 },
  { header: 'Status', key: 'status', width: 14 },
  { header: 'Approved By', key: 'approved_by', width: 14 },
  { header: 'Approved At', key: 'approved_at', width: 25 },
  { header: 'Rejected Reason', key: 'rejected_reason', width: 30 },
];

const VIOLATION_COLUMNS: ExportColumn[] = [
  { header: 'ID', key: 'id', width: 12 },
  { header: 'Driver ID', key: 'driver_id', width: 12 },
  { header: 'Code', key: 'violation_code', width: 16 },
  { header: 'Date', key: 'violation_date', width: 14 },
  { header: 'Content', key: 'content', width: 35 },
  { header: 'Level', key: 'level', width: 14 },
  { header: 'Penalty Amount', key: 'penalty_amount', width: 18, numFmt: '#,##0' },
  { header: 'Status', key: 'status', width: 14 },
  { header: 'Appealed', key: 'is_appealed', width: 12 },
  { header: 'Resolved At', key: 'resolved_at', width: 20 },
];

const TRAINING_RESULT_COLUMNS: ExportColumn[] = [
  { header: 'ID', key: 'id', width: 12 },
  { header: 'Driver ID', key: 'driver_id', width: 12 },
  { header: 'Course ID', key: 'course_id', width: 12 },
  { header: 'Attempt', key: 'attempt_number', width: 12 },
  { header: 'Score', key: 'score', width: 12 },
  { header: 'Result', key: 'result', width: 14 },
  { header: 'Completed At', key: 'completed_at', width: 16 },
  { header: 'Certificate Number', key: 'certificate_number', width: 24 },
  { header: 'Created At', key: 'created_at', width: 25 },
];

@Injectable()
export class ReportsExportService {
  constructor(private readonly reportsService: ReportsService) {}

  async exportAttendance(query: AttendanceReportQueryDto): Promise<ExportFile> {
    return this.createExport(
      'Attendance Report',
      this.buildDateFilename('attendance', query),
      this.stripPagination(query),
      ATTENDANCE_COLUMNS,
      () => this.reportsService.getAttendanceReport(this.stripPagination(query), MAX_EXPORT_ROWS)
    );
  }

  async exportPayroll(query: PayrollReportQueryDto): Promise<ExportFile> {
    const filename = query.year !== undefined && query.month !== undefined
      ? `payroll-report-${query.year}-${String(query.month).padStart(2, '0')}.xlsx`
      : `payroll-report-${this.generatedDate()}.xlsx`;

    return this.createExport(
      'Payroll Report',
      filename,
      this.stripPagination(query),
      PAYROLL_COLUMNS,
      () => this.reportsService.getPayrollReport(this.stripPagination(query), MAX_EXPORT_ROWS)
    );
  }

  async exportLeave(query: LeaveReportQueryDto): Promise<ExportFile> {
    return this.createExport(
      'Leave Requests Report',
      this.buildDateFilename('leave', query),
      this.stripPagination(query),
      LEAVE_COLUMNS,
      () => this.reportsService.getLeaveReport(this.stripPagination(query), MAX_EXPORT_ROWS)
    );
  }

  async exportViolations(query: ViolationReportQueryDto): Promise<ExportFile> {
    return this.createExport(
      'Violations Report',
      this.buildDateFilename('violations', query),
      this.stripPagination(query),
      VIOLATION_COLUMNS,
      () => this.reportsService.getViolationReport(this.stripPagination(query), MAX_EXPORT_ROWS)
    );
  }

  async exportTrainingResults(query: TrainingResultReportQueryDto): Promise<ExportFile> {
    return this.createExport(
      'Training Results Report',
      this.buildDateFilename('training-results', query),
      this.stripPagination(query),
      TRAINING_RESULT_COLUMNS,
      () => this.reportsService.getTrainingResultsReport(this.stripPagination(query), MAX_EXPORT_ROWS)
    );
  }

  private async createExport<T extends object>(
    title: string,
    filename: string,
    filters: T,
    columns: ExportColumn[],
    loadData: () => Promise<ReportData>
  ): Promise<ExportFile> {
    try {
      const report = await loadData();
      const workbook = this.buildWorkbook(title, filters, report, columns);
      const output = await workbook.xlsx.writeBuffer();

      return {
        filename,
        buffer: Buffer.from(output),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        buildErrorResponse('REPORT_EXPORT_FAILED', 'Failed to export report to Excel')
      );
    }
  }

  private buildWorkbook<T extends object>(
    title: string,
    filters: T,
    report: ReportData,
    columns: ExportColumn[]
  ): ExcelJS.Workbook {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Driver Management System';
    workbook.created = new Date();

    const summarySheet = workbook.addWorksheet('Summary');
    summarySheet.columns = [
      { key: 'label', width: 28 },
      { key: 'value', width: 36 },
    ];
    summarySheet.mergeCells('A1:B1');
    summarySheet.getCell('A1').value = title;
    summarySheet.getCell('A1').font = { bold: true, size: 16 };
    summarySheet.addRow([]);
    summarySheet.addRow(['Generated At', new Date().toISOString()]);
    summarySheet.addRow([]);
    summarySheet.addRow(['Applied Filters', '']);
    summarySheet.getRow(summarySheet.rowCount).font = { bold: true };

    const filterEntries = Object.entries(filters).filter(([, value]) => value !== undefined && value !== '');
    if (filterEntries.length === 0) {
      summarySheet.addRow(['Filters', 'All records']);
    } else {
      filterEntries.forEach(([key, value]) => {
        summarySheet.addRow([this.labelize(key), this.toExcelValue(value)]);
      });
    }

    summarySheet.addRow([]);
    summarySheet.addRow(['Summary', '']);
    summarySheet.getRow(summarySheet.rowCount).font = { bold: true };
    Object.entries(report.summary).forEach(([key, value]) => {
      summarySheet.addRow([this.labelize(key), this.toExcelValue(value)]);
    });

    const dataSheet = workbook.addWorksheet('Data', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });
    dataSheet.columns = columns.map((column) => ({
      header: column.header,
      key: column.key,
      width: column.width,
    }));
    dataSheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: columns.length },
    };
    dataSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    dataSheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2563EB' },
    };

    report.rows.forEach((row) => {
      const output = Object.fromEntries(
        columns.map((column) => [column.key, this.toExcelValue(row[column.key])])
      );
      dataSheet.addRow(output);
    });

    columns.forEach((column, index) => {
      if (column.numFmt) {
        dataSheet.getColumn(index + 1).numFmt = column.numFmt;
      }
    });

    return workbook;
  }

  private stripPagination<T extends { skip?: number; limit?: number }>(query: T): T {
    const { skip: _skip, limit: _limit, ...filters } = query;
    return filters as T;
  }

  private buildDateFilename(
    prefix: string,
    query: { from_date?: string; to_date?: string }
  ): string {
    return query.from_date && query.to_date
      ? `${prefix}-report-${query.from_date}-${query.to_date}.xlsx`
      : `${prefix}-report-${this.generatedDate()}.xlsx`;
  }

  private generatedDate(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private labelize(value: string): string {
    return value
      .split('_')
      .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
      .join(' ');
  }

  private toExcelValue(value: unknown): string | number {
    if (value === null || value === undefined || value === '') {
      return '-';
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    if (typeof value === 'number' || typeof value === 'string') {
      return value;
    }
    return String(value);
  }
}
