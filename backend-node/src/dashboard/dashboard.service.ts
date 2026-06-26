import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { DashboardSummaryQueryDto } from './dto/dashboard-summary-query.dto';
import { DashboardSummaryResponseDto } from './dto/dashboard-summary-response.dto';

const DRIVER_STATUSES = ['active', 'probation', 'suspended', 'terminated'] as const;
const ATTENDANCE_STATUSES = ['present', 'absent', 'leave', 'holiday', 'half_day'] as const;
const PAYROLL_STATUSES = ['draft', 'pending', 'approved', 'paid', 'rejected'] as const;
const VIOLATION_STATUSES = ['open', 'resolved', 'appealed', 'dismissed'] as const;
const COURSE_STATUSES = ['scheduled', 'ongoing', 'completed', 'cancelled'] as const;
const TRAINING_RESULTS = ['pending', 'pass', 'fail'] as const;
const EVALUATION_GRADES = ['A', 'B', 'C', 'D', 'F'] as const;
const LEAVE_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;

type DashboardPeriod = {
  year: number;
  month: number;
  startDate: Date;
  nextMonthStart: Date;
  endDate: Date;
};

type CountRow = {
  key: string | null;
  count: number;
};

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummary(query: DashboardSummaryQueryDto): Promise<DashboardSummaryResponseDto> {
    const period = this.resolvePeriod(query);
    const dateRange = {
      gte: period.startDate,
      lt: period.nextMonthStart,
    };
    const payrollWhere: Prisma.payrollsWhereInput = {
      is_deleted: false,
      periods: {
        month: period.month,
        year: period.year,
      },
    };

    try {
      const [
        driversTotal,
        driverRows,
        attendanceRecords,
        attendanceRows,
        attendanceAggregate,
        payrollTotal,
        payrollRows,
        payrollAggregate,
        paidPayrollAggregate,
        violationsTotal,
        violationRows,
        violationAggregate,
        coursesTotal,
        courseRows,
        resultsTotal,
        resultRows,
        evaluationsTotal,
        evaluationRows,
        evaluationAggregate,
        leaveTotal,
        leaveRows,
        leaveAggregate,
      ] = await Promise.all([
        this.prisma.drivers.count({ where: { is_deleted: false } }),
        this.prisma.drivers.groupBy({
          by: ['status'],
          where: { is_deleted: false },
          _count: { _all: true },
        }),
        this.prisma.attendance_records.count({
          where: { is_deleted: false, work_date: dateRange },
        }),
        this.prisma.attendance_records.groupBy({
          by: ['status'],
          where: { is_deleted: false, work_date: dateRange },
          _count: { _all: true },
        }),
        this.prisma.attendance_records.aggregate({
          where: { is_deleted: false, work_date: dateRange },
          _sum: { overtime_hours: true, trip_count: true },
        }),
        this.prisma.payrolls.count({ where: payrollWhere }),
        this.prisma.payrolls.groupBy({
          by: ['status'],
          where: payrollWhere,
          _count: { _all: true },
        }),
        this.prisma.payrolls.aggregate({
          where: payrollWhere,
          _sum: { gross_salary: true, net_salary: true },
        }),
        this.prisma.payrolls.aggregate({
          where: { ...payrollWhere, status: 'paid' },
          _sum: { net_salary: true },
        }),
        this.prisma.violations.count({
          where: { is_deleted: false, violation_date: dateRange },
        }),
        this.prisma.violations.groupBy({
          by: ['status'],
          where: { is_deleted: false, violation_date: dateRange },
          _count: { _all: true },
        }),
        this.prisma.violations.aggregate({
          where: { is_deleted: false, violation_date: dateRange },
          _sum: { penalty_amount: true },
        }),
        this.prisma.courses.count({ where: { is_deleted: false } }),
        this.prisma.courses.groupBy({
          by: ['status'],
          where: { is_deleted: false },
          _count: { _all: true },
        }),
        this.prisma.results.count({
          where: { is_deleted: false, created_at: dateRange },
        }),
        this.prisma.results.groupBy({
          by: ['result'],
          where: { is_deleted: false, created_at: dateRange },
          _count: { _all: true },
        }),
        this.prisma.driver_evaluations.count({
          where: {
            is_deleted: false,
            evaluation_month: period.month,
            evaluation_year: period.year,
          },
        }),
        this.prisma.driver_evaluations.groupBy({
          by: ['overall_grade'],
          where: {
            is_deleted: false,
            evaluation_month: period.month,
            evaluation_year: period.year,
          },
          _count: { _all: true },
        }),
        this.prisma.driver_evaluations.aggregate({
          where: {
            is_deleted: false,
            evaluation_month: period.month,
            evaluation_year: period.year,
          },
          _avg: {
            kpi_score: true,
            customer_rating: true,
            safety_score: true,
          },
        }),
        this.prisma.leave_requests.count({
          where: {
            is_deleted: false,
            start_date: { lt: period.nextMonthStart },
            end_date: { gte: period.startDate },
          },
        }),
        this.prisma.leave_requests.groupBy({
          by: ['status'],
          where: {
            is_deleted: false,
            start_date: { lt: period.nextMonthStart },
            end_date: { gte: period.startDate },
          },
          _count: { _all: true },
        }),
        this.prisma.leave_requests.aggregate({
          where: {
            is_deleted: false,
            start_date: { lt: period.nextMonthStart },
            end_date: { gte: period.startDate },
          },
          _sum: { leave_days: true },
        }),
      ]);

      const drivers = this.toCountMap(
        driverRows.map((row) => ({ key: row.status, count: row._count._all })),
        DRIVER_STATUSES
      );
      const attendance = this.toCountMap(
        attendanceRows.map((row) => ({ key: row.status, count: row._count._all })),
        ATTENDANCE_STATUSES
      );
      const payroll = this.toCountMap(
        payrollRows.map((row) => ({ key: row.status, count: row._count._all })),
        PAYROLL_STATUSES
      );
      const violations = this.toCountMap(
        violationRows.map((row) => ({ key: row.status, count: row._count._all })),
        VIOLATION_STATUSES
      );
      const courses = this.toCountMap(
        courseRows.map((row) => ({ key: row.status, count: row._count._all })),
        COURSE_STATUSES
      );
      const results = this.toCountMap(
        resultRows.map((row) => ({ key: row.result, count: row._count._all })),
        TRAINING_RESULTS
      );
      const grades = this.toCountMap(
        evaluationRows.map((row) => ({ key: row.overall_grade, count: row._count._all })),
        EVALUATION_GRADES
      );
      const leave = this.toCountMap(
        leaveRows.map((row) => ({ key: row.status, count: row._count._all })),
        LEAVE_STATUSES
      );

      return {
        period: {
          year: period.year,
          month: period.month,
          start_date: this.formatDateOnly(period.startDate),
          end_date: this.formatDateOnly(period.endDate),
        },
        drivers: {
          total: driversTotal,
          active: drivers.active,
          probation: drivers.probation,
          suspended: drivers.suspended,
          terminated: drivers.terminated,
        },
        attendance: {
          records: attendanceRecords,
          present: attendance.present,
          absent: attendance.absent,
          leave: attendance.leave,
          holiday: attendance.holiday,
          half_day: attendance.half_day,
          overtime_hours: this.toNumber(attendanceAggregate._sum.overtime_hours),
          trip_count: this.toNumber(attendanceAggregate._sum.trip_count),
        },
        payroll: {
          total: payrollTotal,
          draft: payroll.draft,
          pending: payroll.pending,
          approved: payroll.approved,
          paid: payroll.paid,
          rejected: payroll.rejected,
          gross_salary: this.toNumber(payrollAggregate._sum.gross_salary),
          net_salary: this.toNumber(payrollAggregate._sum.net_salary),
          paid_net_salary: this.toNumber(paidPayrollAggregate._sum.net_salary),
        },
        violations: {
          total: violationsTotal,
          open: violations.open,
          resolved: violations.resolved,
          appealed: violations.appealed,
          dismissed: violations.dismissed,
          penalty_amount: this.toNumber(violationAggregate._sum.penalty_amount),
        },
        training: {
          courses_total: coursesTotal,
          scheduled_courses: courses.scheduled,
          ongoing_courses: courses.ongoing,
          completed_courses: courses.completed,
          cancelled_courses: courses.cancelled,
          results_created_in_period: resultsTotal,
          pending: results.pending,
          pass: results.pass,
          fail: results.fail,
          pass_rate: this.calculatePassRate(results.pass, results.fail),
        },
        evaluations: {
          total: evaluationsTotal,
          average_kpi_score: this.toNumber(evaluationAggregate._avg.kpi_score),
          average_customer_rating: this.toNumber(evaluationAggregate._avg.customer_rating),
          average_safety_score: this.toNumber(evaluationAggregate._avg.safety_score),
          grades: {
            A: grades.A,
            B: grades.B,
            C: grades.C,
            D: grades.D,
            F: grades.F,
          },
        },
        leave: {
          total: leaveTotal,
          pending: leave.pending,
          approved: leave.approved,
          rejected: leave.rejected,
          cancelled: leave.cancelled,
          leave_days_total: this.toNumber(leaveAggregate._sum.leave_days),
        },
      };
    } catch {
      throw new InternalServerErrorException(
        buildErrorResponse('DASHBOARD_SUMMARY_FAILED', 'Failed to load dashboard summary')
      );
    }
  }

  private resolvePeriod(query: DashboardSummaryQueryDto): DashboardPeriod {
    const now = new Date();
    const year = query.year ?? now.getFullYear();
    const month = query.month ?? now.getMonth() + 1;
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const nextMonthStart = new Date(Date.UTC(year, month, 1));
    const endDate = new Date(Date.UTC(year, month, 0));

    return { year, month, startDate, nextMonthStart, endDate };
  }

  private toNumber(value: Prisma.Decimal | bigint | number | null | undefined): number {
    if (value === null || value === undefined) {
      return 0;
    }

    return Number(value);
  }

  private toCountMap<T extends string>(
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

  private round(value: number, decimals = 2): number {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
  }

  private calculatePassRate(pass: number, fail: number): number {
    const completedResults = pass + fail;
    return completedResults === 0 ? 0 : this.round((pass / completedResults) * 100);
  }

  private formatDateOnly(value: Date): string {
    return value.toISOString().slice(0, 10);
  }
}
