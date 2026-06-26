import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import { buildErrorResponse } from '../common/utils/error-response';
import { ReportsService } from './reports.service';
import { AttendanceReportQueryDto } from './dto/attendance-report-query.dto';
import { PayrollReportQueryDto } from './dto/payroll-report-query.dto';
import { LeaveReportQueryDto } from './dto/leave-report-query.dto';
import { ViolationReportQueryDto } from './dto/violation-report-query.dto';
import { TrainingResultReportQueryDto } from './dto/training-result-report-query.dto';
import { ReportResponseDto } from './dto/report-response.dto';

const MAX_PDF_ROWS = 500;
const PDF_MARGIN = 28;
const TABLE_ROW_HEIGHT = 18;

type PdfFile = {
  filename: string;
  buffer: Buffer;
};

type PdfColumn = {
  header: string;
  key: string;
  width: number;
  currency?: boolean;
};

type ReportData = ReportResponseDto<Record<string, number>, Record<string, unknown>>;

const ATTENDANCE_COLUMNS: PdfColumn[] = [
  { header: 'ID', key: 'id', width: 55 },
  { header: 'Driver ID', key: 'driver_id', width: 46 },
  { header: 'Work Date', key: 'work_date', width: 60 },
  { header: 'Status', key: 'status', width: 52 },
  { header: 'Check In', key: 'check_in', width: 52 },
  { header: 'Check Out', key: 'check_out', width: 52 },
  { header: 'Total Hrs', key: 'total_hours', width: 52 },
  { header: 'OT Hrs', key: 'overtime_hours', width: 50 },
  { header: 'Trips', key: 'trip_count', width: 40 },
  { header: 'Source', key: 'check_in_source', width: 60 },
  { header: 'Note', key: 'note', width: 155 },
];

const PAYROLL_COLUMNS: PdfColumn[] = [
  { header: 'ID', key: 'id', width: 55 },
  { header: 'Driver ID', key: 'driver_id', width: 65 },
  { header: 'Period ID', key: 'period_id', width: 65 },
  { header: 'Status', key: 'status', width: 70 },
  { header: 'Gross Salary', key: 'gross_salary', width: 125, currency: true },
  { header: 'Net Salary', key: 'net_salary', width: 125, currency: true },
  { header: 'Approved At', key: 'approved_at', width: 135 },
  { header: 'Paid At', key: 'paid_at', width: 135 },
];

const LEAVE_COLUMNS: PdfColumn[] = [
  { header: 'ID', key: 'id', width: 38 },
  { header: 'Driver', key: 'driver_id', width: 42 },
  { header: 'Type', key: 'leave_type', width: 55 },
  { header: 'Start', key: 'start_date', width: 58 },
  { header: 'End', key: 'end_date', width: 58 },
  { header: 'Days', key: 'leave_days', width: 38 },
  { header: 'Reason', key: 'reason', width: 117 },
  { header: 'Status', key: 'status', width: 52 },
  { header: 'Approved By', key: 'approved_by', width: 62 },
  { header: 'Approved At', key: 'approved_at', width: 95 },
  { header: 'Rejected Reason', key: 'rejected_reason', width: 118 },
];

const VIOLATION_COLUMNS: PdfColumn[] = [
  { header: 'ID', key: 'id', width: 38 },
  { header: 'Driver', key: 'driver_id', width: 44 },
  { header: 'Code', key: 'violation_code', width: 64 },
  { header: 'Date', key: 'violation_date', width: 62 },
  { header: 'Content', key: 'content', width: 172 },
  { header: 'Level', key: 'level', width: 50 },
  { header: 'Penalty', key: 'penalty_amount', width: 80, currency: true },
  { header: 'Status', key: 'status', width: 60 },
  { header: 'Appealed', key: 'is_appealed', width: 50 },
  { header: 'Resolved At', key: 'resolved_at', width: 85 },
];

const TRAINING_RESULT_COLUMNS: PdfColumn[] = [
  { header: 'ID', key: 'id', width: 55 },
  { header: 'Driver ID', key: 'driver_id', width: 65 },
  { header: 'Course ID', key: 'course_id', width: 65 },
  { header: 'Attempt', key: 'attempt_number', width: 60 },
  { header: 'Score', key: 'score', width: 60 },
  { header: 'Result', key: 'result', width: 70 },
  { header: 'Completed At', key: 'completed_at', width: 105 },
  { header: 'Certificate Number', key: 'certificate_number', width: 170 },
  { header: 'Created At', key: 'created_at', width: 135 },
];

@Injectable()
export class ReportsPdfExportService {
  constructor(private readonly reportsService: ReportsService) {}

  async exportAttendance(query: AttendanceReportQueryDto): Promise<PdfFile> {
    return this.createExport(
      'Attendance Report',
      this.buildDateFilename('attendance', query),
      this.stripPagination(query),
      ATTENDANCE_COLUMNS,
      () => this.reportsService.getAttendanceReport(this.stripPagination(query), MAX_PDF_ROWS)
    );
  }

  async exportPayroll(query: PayrollReportQueryDto): Promise<PdfFile> {
    const filename = query.year !== undefined && query.month !== undefined
      ? `payroll-report-${query.year}-${String(query.month).padStart(2, '0')}.pdf`
      : `payroll-report-${this.generatedDate()}.pdf`;

    return this.createExport(
      'Payroll Report',
      filename,
      this.stripPagination(query),
      PAYROLL_COLUMNS,
      () => this.reportsService.getPayrollReport(this.stripPagination(query), MAX_PDF_ROWS)
    );
  }

  async exportLeave(query: LeaveReportQueryDto): Promise<PdfFile> {
    return this.createExport(
      'Leave Requests Report',
      this.buildDateFilename('leave', query),
      this.stripPagination(query),
      LEAVE_COLUMNS,
      () => this.reportsService.getLeaveReport(this.stripPagination(query), MAX_PDF_ROWS)
    );
  }

  async exportViolations(query: ViolationReportQueryDto): Promise<PdfFile> {
    return this.createExport(
      'Violations Report',
      this.buildDateFilename('violations', query),
      this.stripPagination(query),
      VIOLATION_COLUMNS,
      () => this.reportsService.getViolationReport(this.stripPagination(query), MAX_PDF_ROWS)
    );
  }

  async exportTrainingResults(query: TrainingResultReportQueryDto): Promise<PdfFile> {
    return this.createExport(
      'Training Results Report',
      this.buildDateFilename('training-results', query),
      this.stripPagination(query),
      TRAINING_RESULT_COLUMNS,
      () => this.reportsService.getTrainingResultsReport(this.stripPagination(query), MAX_PDF_ROWS)
    );
  }

  private async createExport<T extends object>(
    title: string,
    filename: string,
    filters: T,
    columns: PdfColumn[],
    loadData: () => Promise<ReportData>
  ): Promise<PdfFile> {
    try {
      const report = await loadData();
      return {
        filename,
        buffer: await this.buildPdf(title, filters, report, columns),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        const response = error.getResponse();
        if (
          typeof response === 'object' &&
          response !== null &&
          'code' in response &&
          response.code === 'REPORT_EXPORT_TOO_LARGE'
        ) {
          throw new UnprocessableEntityException(
            buildErrorResponse(
              'REPORT_EXPORT_TOO_LARGE',
              `PDF export exceeds the maximum of ${MAX_PDF_ROWS} rows. Please narrow the filters.`
            )
          );
        }
        throw error;
      }

      throw new InternalServerErrorException(
        buildErrorResponse('REPORT_PDF_EXPORT_FAILED', 'Failed to export report to PDF')
      );
    }
  }

  private buildPdf<T extends object>(
    title: string,
    filters: T,
    report: ReportData,
    columns: PdfColumn[]
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: PDF_MARGIN,
        info: { Title: title, Author: 'Driver Management System' },
      });
      const fonts = this.configureFonts(doc);

      doc.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.font(fonts.bold).fontSize(16).fillColor('#111827').text(title);
      doc.moveDown(0.35);
      doc.font(fonts.regular).fontSize(9).fillColor('#374151')
        .text(`Generated At: ${new Date().toISOString()}`);
      doc.moveDown(0.5);

      this.renderPairs(doc, fonts, 'Applied Filters', Object.entries(filters));
      this.renderPairs(doc, fonts, 'Summary', Object.entries(report.summary));
      doc.moveDown(0.45);
      doc.font(fonts.bold).fontSize(11).fillColor('#111827').text('Data');
      doc.moveDown(0.35);

      this.renderTable(doc, fonts, columns, report.rows);
      doc.end();
    });
  }

  private renderPairs(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    title: string,
    entries: Array<[string, unknown]>
  ): void {
    doc.font(fonts.bold).fontSize(10).fillColor('#111827').text(title);
    const values = entries.filter(([, value]) => value !== undefined && value !== '');
    const rendered = values.length === 0 ? [['Filters', 'All records']] : values;
    const startX = doc.page.margins.left;
    const columnWidth = (doc.page.width - doc.page.margins.left - doc.page.margins.right) / 2;
    const lineHeight = 14;
    let y = doc.y + 3;

    rendered.forEach(([key, value], index) => {
      if (index > 0 && index % 2 === 0) {
        y += lineHeight;
      }
      const x = startX + (index % 2) * columnWidth;
      doc.font(fonts.bold).fontSize(8).fillColor('#4B5563')
        .text(`${this.labelize(String(key))}:`, x, y, { width: 102, lineBreak: false });
      doc.font(fonts.regular).fillColor('#111827')
        .text(this.formatValue(value, this.isCurrencyKey(String(key))), x + 105, y, {
          width: columnWidth - 110,
          lineBreak: false,
          ellipsis: true,
        });
    });

    doc.y = y + lineHeight + 7;
  }

  private renderTable(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    columns: PdfColumn[],
    rows: Array<Record<string, unknown>>
  ): void {
    let y = doc.y;
    y = this.ensureTableSpace(doc, fonts, columns, y, true);
    this.drawHeader(doc, fonts, columns, y);
    y += TABLE_ROW_HEIGHT;

    if (rows.length === 0) {
      doc.font(fonts.regular).fontSize(8).fillColor('#6B7280')
        .text('No data', doc.page.margins.left + 4, y + 5);
      return;
    }

    rows.forEach((row) => {
      if (y + TABLE_ROW_HEIGHT > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        y = doc.page.margins.top;
        this.drawHeader(doc, fonts, columns, y);
        y += TABLE_ROW_HEIGHT;
      }
      this.drawRow(doc, fonts, columns, row, y);
      y += TABLE_ROW_HEIGHT;
    });
  }

  private ensureTableSpace(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    columns: PdfColumn[],
    y: number,
    includeRow: boolean
  ): number {
    const requiredHeight = TABLE_ROW_HEIGHT * (includeRow ? 2 : 1);
    if (y + requiredHeight > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      return doc.page.margins.top;
    }
    return y;
  }

  private drawHeader(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    columns: PdfColumn[],
    y: number
  ): void {
    let x = doc.page.margins.left;
    columns.forEach((column) => {
      doc.save().fillColor('#E5E7EB').rect(x, y, column.width, TABLE_ROW_HEIGHT).fill().restore();
      doc.rect(x, y, column.width, TABLE_ROW_HEIGHT).strokeColor('#D1D5DB').stroke();
      doc.font(fonts.bold).fontSize(7).fillColor('#111827').text(column.header, x + 3, y + 5, {
        width: column.width - 6,
        lineBreak: false,
        ellipsis: true,
      });
      x += column.width;
    });
  }

  private drawRow(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    columns: PdfColumn[],
    row: Record<string, unknown>,
    y: number
  ): void {
    let x = doc.page.margins.left;
    columns.forEach((column) => {
      doc.rect(x, y, column.width, TABLE_ROW_HEIGHT).strokeColor('#E5E7EB').stroke();
      doc.font(fonts.regular).fontSize(7).fillColor('#1F2937').text(
        this.formatValue(row[column.key], column.currency === true),
        x + 3,
        y + 5,
        { width: column.width - 6, lineBreak: false, ellipsis: true }
      );
      x += column.width;
    });
  }

  private configureFonts(doc: PDFKit.PDFDocument): { regular: string; bold: string } {
    const fontPairs = [
      {
        regular: join(process.cwd(), 'assets', 'fonts', 'NotoSans-Regular.ttf'),
        bold: join(process.cwd(), 'assets', 'fonts', 'NotoSans-Bold.ttf'),
      },
      {
        regular: 'C:\\Windows\\Fonts\\arial.ttf',
        bold: 'C:\\Windows\\Fonts\\arialbd.ttf',
      },
    ];
    const fonts = fontPairs.find((pair) => existsSync(pair.regular) && existsSync(pair.bold));
    if (fonts) {
      doc.registerFont('ReportRegular', fonts.regular);
      doc.registerFont('ReportBold', fonts.bold);
      return { regular: 'ReportRegular', bold: 'ReportBold' };
    }

    return { regular: 'Helvetica', bold: 'Helvetica-Bold' };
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
      ? `${prefix}-report-${query.from_date}-${query.to_date}.pdf`
      : `${prefix}-report-${this.generatedDate()}.pdf`;
  }

  private generatedDate(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private isCurrencyKey(key: string): boolean {
    return key.includes('salary') || key.includes('penalty_amount');
  }

  private formatValue(value: unknown, currency = false): string {
    if (value === null || value === undefined || value === '') {
      return '-';
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    if (currency && typeof value === 'number') {
      return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value);
    }
    return String(value);
  }

  private labelize(value: string): string {
    return value
      .split('_')
      .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
      .join(' ');
  }
}
