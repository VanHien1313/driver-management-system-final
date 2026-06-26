import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { AttendanceReportQueryDto } from './dto/attendance-report-query.dto';
import { PayrollReportQueryDto } from './dto/payroll-report-query.dto';
import { LeaveReportQueryDto } from './dto/leave-report-query.dto';
import { ViolationReportQueryDto } from './dto/violation-report-query.dto';
import { TrainingResultReportQueryDto } from './dto/training-result-report-query.dto';
import { ReportMetaDto, ReportResponseDto } from './dto/report-response.dto';

const ATTENDANCE_STATUSES = ['present', 'absent', 'leave', 'holiday', 'half_day'] as const;
const LEAVE_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;
const VIOLATION_STATUSES = ['open', 'resolved', 'appealed', 'dismissed'] as const;
const TRAINING_RESULTS = ['pending', 'pass', 'fail'] as const;

type CountRow = {
  key: string | null;
  count: number;
};

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getAttendanceReport(
    query: AttendanceReportQueryDto,
    exportMaxRows?: number
  ): Promise<ReportResponseDto<Record<string, number>, Record<string, unknown>>> {
    this.validateDateRange(query.from_date, query.to_date);
    const where: Prisma.attendance_recordsWhereInput = { is_deleted: false };

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.from_date || query.to_date) {
      where.work_date = this.buildDateFilter(query.from_date, query.to_date);
    }

    try {
      if (exportMaxRows !== undefined) {
        const exportTotal = await this.prisma.attendance_records.count({ where });
        this.ensureExportRowLimit(exportTotal, exportMaxRows);
      }

      const [total, statusRows, aggregate, rows] = await Promise.all([
        this.prisma.attendance_records.count({ where }),
        this.prisma.attendance_records.groupBy({
          by: ['status'],
          where,
          _count: { _all: true },
        }),
        this.prisma.attendance_records.aggregate({
          where,
          _sum: { overtime_hours: true, trip_count: true },
        }),
        this.prisma.attendance_records.findMany({
          where,
          orderBy: [{ work_date: 'desc' }, { id: 'desc' }],
          skip: exportMaxRows === undefined ? query.skip ?? 0 : 0,
          take: exportMaxRows ?? query.limit ?? 50,
        }),
      ]);

      const statuses = this.buildCountMap(
        statusRows.map((row) => ({ key: row.status, count: row._count._all })),
        ATTENDANCE_STATUSES
      );

      return {
        meta: this.buildMeta('attendance', query, total),
        summary: {
          total_records: total,
          present: statuses.present,
          absent: statuses.absent,
          leave: statuses.leave,
          holiday: statuses.holiday,
          half_day: statuses.half_day,
          overtime_hours: this.toNumber(aggregate._sum.overtime_hours),
          trip_count: this.toNumber(aggregate._sum.trip_count),
        },
        rows: rows.map((row) => ({
          id: row.id.toString(),
          driver_id: row.driver_id,
          work_date: this.toDateOnly(row.work_date),
          status: row.status,
          check_in: this.toTimeOnly(row.check_in),
          check_out: this.toTimeOnly(row.check_out),
          total_hours: this.toNumber(row.total_hours),
          overtime_hours: this.toNumber(row.overtime_hours),
          trip_count: row.trip_count,
          check_in_source: row.check_in_source,
          note: row.note,
        })),
      };
    } catch (error) {
      this.handleReportError(error);
    }
  }

  async getPayrollReport(
    query: PayrollReportQueryDto,
    exportMaxRows?: number
  ): Promise<ReportResponseDto<Record<string, number>, Record<string, unknown>>> {
    const where: Prisma.payrollsWhereInput = { is_deleted: false };

    if (query.period_id !== undefined) {
      where.period_id = query.period_id;
    }
    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.year !== undefined || query.month !== undefined) {
      where.periods = {
        ...(query.year !== undefined ? { year: query.year } : {}),
        ...(query.month !== undefined ? { month: query.month } : {}),
      };
    }

    try {
      if (exportMaxRows !== undefined) {
        const exportTotal = await this.prisma.payrolls.count({ where });
        this.ensureExportRowLimit(exportTotal, exportMaxRows);
      }

      const [total, aggregate, paidAggregate, rows] = await Promise.all([
        this.prisma.payrolls.count({ where }),
        this.prisma.payrolls.aggregate({
          where,
          _sum: { gross_salary: true, net_salary: true },
        }),
        this.prisma.payrolls.aggregate({
          where: { ...where, status: 'paid' },
          _sum: { net_salary: true },
        }),
        this.prisma.payrolls.findMany({
          where,
          orderBy: [{ period_id: 'desc' }, { id: 'desc' }],
          skip: exportMaxRows === undefined ? query.skip ?? 0 : 0,
          take: exportMaxRows ?? query.limit ?? 50,
        }),
      ]);

      return {
        meta: this.buildMeta('payroll', query, total),
        summary: {
          total_records: total,
          gross_salary_total: this.toNumber(aggregate._sum.gross_salary),
          net_salary_total: this.toNumber(aggregate._sum.net_salary),
          paid_net_salary_total: this.toNumber(paidAggregate._sum.net_salary),
        },
        rows: rows.map((row) => ({
          id: row.id,
          driver_id: row.driver_id,
          period_id: row.period_id,
          status: row.status,
          gross_salary: this.toNullableNumber(row.gross_salary),
          net_salary: this.toNumber(row.net_salary),
          approved_at: row.approved_at,
          paid_at: row.paid_at,
        })),
      };
    } catch (error) {
      this.handleReportError(error);
    }
  }

  async getLeaveReport(
    query: LeaveReportQueryDto,
    exportMaxRows?: number
  ): Promise<ReportResponseDto<Record<string, number>, Record<string, unknown>>> {
    this.validateDateRange(query.from_date, query.to_date);
    const where: Prisma.leave_requestsWhereInput = { is_deleted: false };

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.leave_type) {
      where.leave_type = query.leave_type;
    }
    if (query.from_date) {
      where.end_date = { gte: this.parseDateOnly(query.from_date, 'from_date') };
    }
    if (query.to_date) {
      where.start_date = { lte: this.parseDateOnly(query.to_date, 'to_date') };
    }

    try {
      if (exportMaxRows !== undefined) {
        const exportTotal = await this.prisma.leave_requests.count({ where });
        this.ensureExportRowLimit(exportTotal, exportMaxRows);
      }

      const [total, statusRows, aggregate, rows] = await Promise.all([
        this.prisma.leave_requests.count({ where }),
        this.prisma.leave_requests.groupBy({
          by: ['status'],
          where,
          _count: { _all: true },
        }),
        this.prisma.leave_requests.aggregate({
          where,
          _sum: { leave_days: true },
        }),
        this.prisma.leave_requests.findMany({
          where,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          skip: exportMaxRows === undefined ? query.skip ?? 0 : 0,
          take: exportMaxRows ?? query.limit ?? 50,
        }),
      ]);

      const statuses = this.buildCountMap(
        statusRows.map((row) => ({ key: row.status, count: row._count._all })),
        LEAVE_STATUSES
      );

      return {
        meta: this.buildMeta('leave', query, total),
        summary: {
          total_records: total,
          pending: statuses.pending,
          approved: statuses.approved,
          rejected: statuses.rejected,
          cancelled: statuses.cancelled,
          leave_days_total: this.toNumber(aggregate._sum.leave_days),
        },
        rows: rows.map((row) => ({
          id: row.id,
          driver_id: row.driver_id,
          leave_type: row.leave_type,
          start_date: this.toDateOnly(row.start_date),
          end_date: this.toDateOnly(row.end_date),
          leave_days: row.leave_days,
          reason: row.reason,
          status: row.status,
          approved_by: row.approved_by,
          approved_at: row.approved_at,
          rejected_reason: row.rejected_reason,
        })),
      };
    } catch (error) {
      this.handleReportError(error);
    }
  }

  async getViolationReport(
    query: ViolationReportQueryDto,
    exportMaxRows?: number
  ): Promise<ReportResponseDto<Record<string, number>, Record<string, unknown>>> {
    this.validateDateRange(query.from_date, query.to_date);
    const where: Prisma.violationsWhereInput = { is_deleted: false };

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.level) {
      where.level = query.level;
    }
    if (query.from_date || query.to_date) {
      where.violation_date = this.buildDateFilter(query.from_date, query.to_date);
    }

    try {
      if (exportMaxRows !== undefined) {
        const exportTotal = await this.prisma.violations.count({ where });
        this.ensureExportRowLimit(exportTotal, exportMaxRows);
      }

      const [total, statusRows, aggregate, rows] = await Promise.all([
        this.prisma.violations.count({ where }),
        this.prisma.violations.groupBy({
          by: ['status'],
          where,
          _count: { _all: true },
        }),
        this.prisma.violations.aggregate({
          where,
          _sum: { penalty_amount: true },
        }),
        this.prisma.violations.findMany({
          where,
          orderBy: [{ violation_date: 'desc' }, { id: 'desc' }],
          skip: exportMaxRows === undefined ? query.skip ?? 0 : 0,
          take: exportMaxRows ?? query.limit ?? 50,
        }),
      ]);

      const statuses = this.buildCountMap(
        statusRows.map((row) => ({ key: row.status, count: row._count._all })),
        VIOLATION_STATUSES
      );

      return {
        meta: this.buildMeta('violations', query, total),
        summary: {
          total_records: total,
          open: statuses.open,
          resolved: statuses.resolved,
          appealed: statuses.appealed,
          dismissed: statuses.dismissed,
          penalty_amount_total: this.toNumber(aggregate._sum.penalty_amount),
        },
        rows: rows.map((row) => ({
          id: row.id,
          driver_id: row.driver_id,
          violation_code: row.violation_code,
          violation_date: this.toDateOnly(row.violation_date),
          content: row.content,
          level: row.level,
          penalty_amount: this.toNumber(row.penalty_amount),
          status: row.status,
          is_appealed: row.is_appealed,
          resolved_at: this.toDateOnly(row.resolved_at),
        })),
      };
    } catch (error) {
      this.handleReportError(error);
    }
  }

  async getTrainingResultsReport(
    query: TrainingResultReportQueryDto,
    exportMaxRows?: number
  ): Promise<ReportResponseDto<Record<string, number>, Record<string, unknown>>> {
    this.validateDateRange(query.from_date, query.to_date);
    const where: Prisma.resultsWhereInput = { is_deleted: false };

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }
    if (query.course_id !== undefined) {
      where.course_id = query.course_id;
    }
    if (query.result) {
      where.result = query.result;
    }
    if (query.from_date || query.to_date) {
      where.created_at = this.buildDateFilter(query.from_date, query.to_date);
    }

    try {
      if (exportMaxRows !== undefined) {
        const exportTotal = await this.prisma.results.count({ where });
        this.ensureExportRowLimit(exportTotal, exportMaxRows);
      }

      const [total, resultRows, rows] = await Promise.all([
        this.prisma.results.count({ where }),
        this.prisma.results.groupBy({
          by: ['result'],
          where,
          _count: { _all: true },
        }),
        this.prisma.results.findMany({
          where,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          skip: exportMaxRows === undefined ? query.skip ?? 0 : 0,
          take: exportMaxRows ?? query.limit ?? 50,
        }),
      ]);

      const results = this.buildCountMap(
        resultRows.map((row) => ({ key: row.result, count: row._count._all })),
        TRAINING_RESULTS
      );

      return {
        meta: this.buildMeta('training-results', query, total),
        summary: {
          total_records: total,
          pending: results.pending,
          pass: results.pass,
          fail: results.fail,
          pass_rate: this.calculatePassRate(results.pass, results.fail),
        },
        rows: rows.map((row) => ({
          id: row.id,
          driver_id: row.driver_id,
          course_id: row.course_id,
          attempt_number: row.attempt_number,
          score: this.toNullableNumber(row.score),
          result: row.result,
          completed_at: this.toDateOnly(row.completed_at),
          certificate_number: row.certificate_number,
          created_at: row.created_at,
        })),
      };
    } catch (error) {
      this.handleReportError(error);
    }
  }

  private validateDateRange(fromDate?: string, toDate?: string): void {
    if (!fromDate || !toDate) {
      return;
    }

    if (this.parseDateOnly(fromDate, 'from_date') > this.parseDateOnly(toDate, 'to_date')) {
      throw new BadRequestException(
        buildErrorResponse('INVALID_REPORT_QUERY', 'Invalid report query', [
          { field: 'to_date', message: 'to_date must be greater than or equal to from_date' },
        ])
      );
    }
  }

  private buildDateFilter(fromDate?: string, toDate?: string): Prisma.DateTimeFilter {
    return {
      ...(fromDate ? { gte: this.parseDateOnly(fromDate, 'from_date') } : {}),
      ...(toDate ? { lte: this.parseDateOnly(toDate, 'to_date') } : {}),
    };
  }

  private parseDateOnly(value: string, field: string): Date {
    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException(
        buildErrorResponse('INVALID_REPORT_QUERY', 'Invalid report query', [
          { field, message: `${field} must use a valid YYYY-MM-DD date` },
        ])
      );
    }

    return date;
  }

  private toNumber(value: unknown): number {
    if (value === null || value === undefined) {
      return 0;
    }
    if (value instanceof Prisma.Decimal) {
      return value.toNumber();
    }
    if (typeof value === 'bigint') {
      return Number(value);
    }
    return Number(value);
  }

  private toNullableNumber(value: unknown): number | null {
    return value === null || value === undefined ? null : this.toNumber(value);
  }

  private toDateOnly(value: Date | null): string | null {
    return value ? value.toISOString().slice(0, 10) : null;
  }

  private toTimeOnly(value: Date | null): string | null {
    if (!value) {
      return null;
    }

    const hours = value.getUTCHours().toString().padStart(2, '0');
    const minutes = value.getUTCMinutes().toString().padStart(2, '0');
    const seconds = value.getUTCSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }

  private calculatePassRate(pass: number, fail: number): number {
    const completed = pass + fail;
    return completed === 0 ? 0 : Math.round((pass / completed) * 10000) / 100;
  }

  private buildMeta(
    reportType: string,
    query: object,
    total: number
  ): ReportMetaDto {
    const values = query as Record<string, unknown>;
    const filters = Object.fromEntries(
      Object.entries(values).filter(
        ([key, value]) => key !== 'skip' && key !== 'limit' && value !== undefined
      )
    );

    return {
      report_type: reportType,
      filters,
      skip: typeof values.skip === 'number' ? values.skip : 0,
      limit: typeof values.limit === 'number' ? values.limit : 50,
      total,
    };
  }

  private buildCountMap<T extends string>(
    rows: CountRow[],
    allowedKeys: readonly T[]
  ): Record<T, number> {
    const counts = Object.fromEntries(allowedKeys.map((key) => [key, 0])) as Record<T, number>;

    rows.forEach((row) => {
      if (row.key && allowedKeys.includes(row.key as T)) {
        counts[row.key as T] = row.count;
      }
    });

    return counts;
  }

  private handleReportError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('REPORT_GENERATION_FAILED', 'Failed to generate report')
    );
  }

  private ensureExportRowLimit(total: number, maxRows: number): void {
    if (total > maxRows) {
      throw new UnprocessableEntityException(
        buildErrorResponse(
          'REPORT_EXPORT_TOO_LARGE',
          `Report export exceeds the maximum of ${maxRows} rows. Please narrow the filters.`
        )
      );
    }
  }
}
