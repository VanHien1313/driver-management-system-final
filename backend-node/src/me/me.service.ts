import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { CreateMyLeaveRequestDto } from './dto/create-my-leave-request.dto';
import { MeAttendanceQueryDto } from './dto/me-attendance-query.dto';
import { MeLeaveQueryDto } from './dto/me-leave-query.dto';
import { MePaginationDto } from './dto/me-pagination.dto';
import { MePayrollQueryDto } from './dto/me-payroll-query.dto';
import { MeProfileResponseDto } from './dto/me-profile-response.dto';
import { MeScheduleQueryDto } from './dto/me-schedule-query.dto';
import { MeTrainingResultQueryDto } from './dto/me-training-result-query.dto';
import { MeViolationQueryDto } from './dto/me-violation-query.dto';
import { UpdateMyLeaveRequestDto } from './dto/update-my-leave-request.dto';
import { AppealMyViolationDto } from './dto/appeal-my-violation.dto';
import { CreateProfileUpdateRequestDto } from './dto/create-profile-update-request.dto';
import { MeProfileUpdateQueryDto } from './dto/me-profile-update-query.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { MeNotificationQueryDto } from './dto/me-notification-query.dto';
import { REQUEST_TYPE_PROFILE_UPDATE } from './constants';
import {
  MePayslipPdfService,
  MyPayslipPdfFile,
  MyPayslipPdfData,
} from './me-payslip-pdf.service';

type CurrentDriver = {
  id: number;
  driver_code: string;
  full_name: string;
  date_of_birth: Date;
  gender: string;
  citizen_id: string;
  phone: string;
  email: string | null;
  address: string | null;
  emergency_contact: string | null;
  emergency_phone: string | null;
  status: string;
};

type MeListResponse<T> = {
  meta: {
    skip: number;
    limit: number;
    total: number;
  };
  rows: T[];
};

type MyLeaveRequestRecord = {
  id: number;
  driver_id: number;
  leave_type: string;
  start_date: Date;
  end_date: Date;
  leave_days: number | null;
  reason: string | null;
  status: string;
  approved_at: Date | null;
  rejected_reason: string | null;
  created_at: Date;
};

type MyPayrollRecord = {
  id: number;
  period_id: number;
  base_salary: Prisma.Decimal;
  trip_count: number;
  overtime_pay: Prisma.Decimal;
  allowance_total: Prisma.Decimal;
  bonus_total: Prisma.Decimal;
  penalty_total: Prisma.Decimal;
  insurance_amount: Prisma.Decimal;
  tax_amount: Prisma.Decimal;
  gross_salary: Prisma.Decimal | null;
  net_salary: Prisma.Decimal;
  status: string;
  paid_at: Date | null;
  periods: {
    id: number;
    year: number;
    month: number;
    start_date: Date;
    end_date: Date;
  };
  payroll_items: Array<{
    id: number;
    item_type: string;
    description: string | null;
    amount: Prisma.Decimal;
    is_deduction: boolean;
  }>;
};

type MyScheduleAssignmentRecord = {
  id: number;
  start_datetime: Date;
  end_datetime: Date;
  assignment_type: string;
  status: string;
  location: string | null;
  task_description: string | null;
  notes: string | null;
  created_at: Date;
  updated_at: Date | null;
  work_shifts: {
    id: number;
    shift_code: string;
    shift_name: string;
    default_start_time: Date;
    default_end_time: Date;
  };
};

@Injectable()
export class MeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payslipPdfService: MePayslipPdfService,
    private readonly notificationsService: NotificationsService
  ) {}

  async getProfile(userId: number): Promise<MeProfileResponseDto> {
    const [user, driver] = await Promise.all([
      this.prisma.users.findFirst({
        where: { id: userId, status: 'active', is_deleted: false },
        select: {
          id: true,
          username: true,
          full_name: true,
          email: true,
          roles: { select: { role_name: true } },
        },
      }),
      this.resolveCurrentDriver(userId),
    ]);

    if (!user) {
      throw new UnauthorizedException(
        buildErrorResponse('NOT_AUTHENTICATED', 'Vui lòng đăng nhập.')
      );
    }

    const license = await this.prisma.driver_licenses.findFirst({
      where: {
        driver_id: driver.id,
        status: 'valid',
        is_deleted: false,
      },
      orderBy: [{ expiry_date: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        license_number: true,
        license_class: true,
        issue_date: true,
        expiry_date: true,
        issuing_authority: true,
        status: true,
      },
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        email: user.email,
        role: user.roles.role_name,
      },
      driver: {
        id: driver.id,
        driver_code: driver.driver_code,
        full_name: driver.full_name,
        date_of_birth: this.toDateOnly(driver.date_of_birth),
        gender: driver.gender,
        citizen_id_masked: this.maskCitizenId(driver.citizen_id),
        phone: driver.phone,
        email: driver.email,
        address: driver.address,
        status: driver.status,
      },
      license: license
        ? {
            id: license.id,
            license_number: license.license_number,
            license_class: license.license_class,
            issue_date: this.toDateOnly(license.issue_date),
            expiry_date: this.toDateOnly(license.expiry_date),
            issuing_authority: license.issuing_authority,
            status: license.status,
          }
        : null,
    };
  }

  async getMyAttendance(
    userId: number,
    query: MeAttendanceQueryDto
  ): Promise<MeListResponse<Record<string, unknown>>> {
    const driver = await this.resolveCurrentDriver(userId);
    this.validateDateRange(query.from_date, query.to_date);

    const where: Prisma.attendance_recordsWhereInput = {
      driver_id: driver.id,
      is_deleted: false,
      ...(query.status ? { status: query.status } : {}),
    };

    if (query.from_date || query.to_date) {
      where.work_date = this.buildDateFilter(query.from_date, query.to_date);
    }

    try {
      const [total, rows] = await Promise.all([
        this.prisma.attendance_records.count({ where }),
        this.prisma.attendance_records.findMany({
          where,
          orderBy: [{ work_date: 'desc' }, { id: 'desc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          select: {
            id: true,
            work_date: true,
            status: true,
            check_in: true,
            check_out: true,
            total_hours: true,
            overtime_hours: true,
            trip_count: true,
            check_in_source: true,
            note: true,
          },
        }),
      ]);

      return {
        meta: this.buildMeta(query, total),
        rows: rows.map((row) => ({
          id: row.id.toString(),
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
      this.handleSelfServiceQueryError(error);
    }
  }

  async getMySchedule(
    userId: number,
    query: MeScheduleQueryDto
  ): Promise<MeListResponse<Record<string, unknown>>> {
    const driver = await this.resolveCurrentDriver(userId);
    this.validateMyScheduleDateRange(query.date_from, query.date_to);

    const where: Prisma.driver_assignmentsWhereInput = {
      driver_id: driver.id,
      is_deleted: false,
      ...(query.status ? { status: query.status } : {}),
    };

    const range = this.buildMyScheduleOverlapFilter(query.date_from, query.date_to);
    if (range.length > 0) {
      where.AND = range;
    }

    try {
      const [total, rows] = await Promise.all([
        this.prisma.driver_assignments.count({ where }),
        this.prisma.driver_assignments.findMany({
          where,
          orderBy: [{ start_datetime: 'asc' }, { id: 'asc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          select: this.getMyScheduleAssignmentSelect(),
        }),
      ]);

      return {
        meta: this.buildMeta(query, total),
        rows: rows.map((row) => this.mapMyScheduleAssignment(row)),
      };
    } catch (error) {
      this.handleGetMyScheduleError(error);
    }
  }

  async getMyScheduleDetail(
    userId: number,
    assignmentId: number
  ): Promise<Record<string, unknown>> {
    try {
      const assignment = await this.findMyScheduleAssignmentOrThrow(userId, assignmentId);
      return this.mapMyScheduleAssignment(assignment);
    } catch (error) {
      this.handleGetMyAssignmentError(error);
    }
  }

  async getMyPayrolls(
    userId: number,
    query: MePayrollQueryDto
  ): Promise<MeListResponse<Record<string, unknown>>> {
    const driver = await this.resolveCurrentDriver(userId);
    const where: Prisma.payrollsWhereInput = {
      driver_id: driver.id,
      is_deleted: false,
      status: { in: ['approved', 'paid'] },
    };

    if (query.year !== undefined || query.month !== undefined) {
      where.periods = {
        ...(query.year !== undefined ? { year: query.year } : {}),
        ...(query.month !== undefined ? { month: query.month } : {}),
      };
    }

    try {
      const [total, rows] = await Promise.all([
        this.prisma.payrolls.count({ where }),
        this.prisma.payrolls.findMany({
          where,
          orderBy: [{ period_id: 'desc' }, { id: 'desc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          select: {
            id: true,
            period_id: true,
            status: true,
            gross_salary: true,
            allowance_total: true,
            bonus_total: true,
            penalty_total: true,
            insurance_amount: true,
            tax_amount: true,
            net_salary: true,
            paid_at: true,
            periods: { select: { year: true, month: true } },
          },
        }),
      ]);

      return {
        meta: this.buildMeta(query, total),
        rows: rows.map((row) => ({
          id: row.id,
          period_id: row.period_id,
          period_year: row.periods.year,
          period_month: row.periods.month,
          period_name: `${row.periods.month.toString().padStart(2, '0')}/${row.periods.year}`,
          status: row.status,
          gross_salary: this.toNullableNumber(row.gross_salary),
          allowance_total: this.toNumber(row.allowance_total),
          bonus_total: this.toNumber(row.bonus_total),
          penalty_total: this.toNumber(row.penalty_total),
          insurance_amount: this.toNumber(row.insurance_amount),
          tax_amount: this.toNumber(row.tax_amount),
          net_salary: this.toNumber(row.net_salary),
          paid_at: row.paid_at,
        })),
      };
    } catch (error) {
      this.handleSelfServiceQueryError(error);
    }
  }

  async getMyPayrollDetail(userId: number, payrollId: number): Promise<Record<string, unknown>> {
    try {
      const { payroll } = await this.findPublishedMyPayrollForCurrentDriver(userId, payrollId);
      return this.mapMyPayrollDetail(payroll);
    } catch (error) {
      this.handleGetMyPayrollError(error);
    }
  }

  async getMyPayslipPdf(userId: number, payrollId: number): Promise<MyPayslipPdfFile> {
    try {
      const { driver, payroll } = await this.findPublishedMyPayrollForCurrentDriver(userId, payrollId);
      return this.payslipPdfService.buildPayslip(this.mapMyPayslipPdfData(driver, payroll));
    } catch (error) {
      this.handleGetMyPayslipError(error);
    }
  }

  async getMyLeaveRequests(
    userId: number,
    query: MeLeaveQueryDto
  ): Promise<MeListResponse<Record<string, unknown>>> {
    const driver = await this.resolveCurrentDriver(userId);
    const where: Prisma.leave_requestsWhereInput = {
      driver_id: driver.id,
      is_deleted: false,
      ...(query.status ? { status: query.status } : {}),
      ...(query.leave_type ? { leave_type: query.leave_type } : {}),
    };

    try {
      const [total, rows] = await Promise.all([
        this.prisma.leave_requests.count({ where }),
        this.prisma.leave_requests.findMany({
          where,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          select: {
            id: true,
            leave_type: true,
            start_date: true,
            end_date: true,
            leave_days: true,
            reason: true,
            status: true,
            approved_at: true,
            rejected_reason: true,
            created_at: true,
          },
        }),
      ]);

      return {
        meta: this.buildMeta(query, total),
        rows: rows.map((row) => this.mapMyLeaveRequest(row)),
      };
    } catch (error) {
      this.handleSelfServiceQueryError(error);
    }
  }

  async createMyLeaveRequest(
    userId: number,
    data: CreateMyLeaveRequestDto
  ): Promise<Record<string, unknown>> {
    const driver = await this.resolveCurrentDriver(userId);
    const startDate = this.parseDateOnly(data.start_date, 'start_date');
    const endDate = this.parseDateOnly(data.end_date, 'end_date');

    if (endDate < startDate) {
      throw new BadRequestException(
        buildErrorResponse('INVALID_SELF_SERVICE_QUERY', 'Khoảng ngày nghỉ không hợp lệ.', [
          { field: 'end_date', message: 'end_date must be greater than or equal to start_date' },
        ])
      );
    }

    const reason = this.normalizeNullableString(data.reason);

    try {
      const overlap = await this.prisma.leave_requests.findFirst({
        where: {
          driver_id: driver.id,
          status: { in: ['pending', 'approved'] },
          is_deleted: false,
          start_date: { lte: endDate },
          end_date: { gte: startDate },
        },
        select: { id: true },
      });

      if (overlap) {
        throw new ConflictException(
          buildErrorResponse('LEAVE_DATE_OVERLAP', 'Bạn đã có đơn nghỉ trong khoảng thời gian này.')
        );
      }

      const created = await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`
          INSERT INTO [training].[leave_requests] (
            [driver_id],
            [leave_type],
            [start_date],
            [end_date],
            [reason],
            [status]
          )
          VALUES (
            ${driver.id},
            ${data.leave_type},
            ${startDate},
            ${endDate},
            ${reason},
            ${'pending'}
          )
        `;

        return tx.leave_requests.findFirst({
          where: {
            driver_id: driver.id,
            leave_type: data.leave_type,
            start_date: startDate,
            end_date: endDate,
            reason,
            status: 'pending',
            is_deleted: false,
          },
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          select: {
            id: true,
            leave_type: true,
            start_date: true,
            end_date: true,
            leave_days: true,
            reason: true,
            status: true,
            approved_at: true,
            rejected_reason: true,
            created_at: true,
          },
        });
      });

      if (!created) {
        throw new InternalServerErrorException(
          buildErrorResponse('CREATE_MY_LEAVE_REQUEST_FAILED', 'Không thể tạo đơn nghỉ phép.')
        );
      }

      return this.mapMyLeaveRequest(created);
    } catch (error) {
      this.handleCreateMyLeaveError(error);
    }
  }

  async updateMyLeaveRequest(
    userId: number,
    leaveId: number,
    data: UpdateMyLeaveRequestDto
  ): Promise<Record<string, unknown>> {
    this.ensureMyLeaveUpdateHasEditableField(data);
    const driver = await this.resolveCurrentDriver(userId);

    try {
      const existing = await this.findMyLeaveRequestForMutation(leaveId, driver.id);
      this.ensureMyLeaveRequestPending(existing);

      const effective = {
        leave_type: data.leave_type === undefined || data.leave_type === null
          ? existing.leave_type
          : data.leave_type,
        start_date: data.start_date === undefined || data.start_date === null
          ? existing.start_date
          : this.parseDateOnly(data.start_date, 'start_date'),
        end_date: data.end_date === undefined || data.end_date === null
          ? existing.end_date
          : this.parseDateOnly(data.end_date, 'end_date'),
        reason: data.reason === undefined ? existing.reason : this.normalizeNullableString(data.reason),
      };

      if (effective.end_date < effective.start_date) {
        throw new BadRequestException(
          buildErrorResponse('INVALID_SELF_SERVICE_QUERY', 'Leave date range is invalid.', [
            { field: 'end_date', message: 'end_date must be greater than or equal to start_date' },
          ])
        );
      }

      const updated = await this.prisma.$transaction(async (tx) => {
        const overlap = await tx.leave_requests.findFirst({
          where: {
            id: { not: leaveId },
            driver_id: driver.id,
            status: { in: ['pending', 'approved'] },
            is_deleted: false,
            start_date: { lte: effective.end_date },
            end_date: { gte: effective.start_date },
          },
          select: { id: true },
        });

        if (overlap) {
          throw new ConflictException(
            buildErrorResponse('LEAVE_DATE_OVERLAP', 'You already have a leave request in this date range.')
          );
        }

        const result = await tx.leave_requests.updateMany({
          where: {
            id: leaveId,
            driver_id: driver.id,
            status: 'pending',
            is_deleted: false,
          },
          data: {
            leave_type: effective.leave_type,
            start_date: effective.start_date,
            end_date: effective.end_date,
            reason: effective.reason,
            updated_at: new Date(),
          },
        });

        if (result.count === 0) {
          const current = await tx.leave_requests.findFirst({
            where: { id: leaveId, driver_id: driver.id, is_deleted: false },
            select: { id: true, status: true },
          });

          if (!current) {
            this.throwMyLeaveRequestNotFound();
          }

          this.throwMyLeaveRequestNotPending();
        }

        return tx.leave_requests.findFirst({
          where: { id: leaveId, driver_id: driver.id, is_deleted: false },
          select: this.getMyLeaveRequestSelect(),
        });
      });

      if (!updated) {
        this.throwMyLeaveRequestNotFound();
      }

      return this.mapMyLeaveRequest(updated);
    } catch (error) {
      this.handleUpdateMyLeaveError(error);
    }
  }

  async deleteMyLeaveRequest(userId: number, leaveId: number): Promise<void> {
    const driver = await this.resolveCurrentDriver(userId);

    try {
      const existing = await this.findMyLeaveRequestForMutation(leaveId, driver.id);
      this.ensureMyLeaveRequestPending(existing);

      const result = await this.prisma.leave_requests.updateMany({
        where: {
          id: leaveId,
          driver_id: driver.id,
          status: 'pending',
          is_deleted: false,
        },
        data: {
          is_deleted: true,
          deleted_at: new Date(),
          updated_at: new Date(),
        },
      });

      if (result.count === 0) {
        const current = await this.prisma.leave_requests.findFirst({
          where: { id: leaveId, driver_id: driver.id, is_deleted: false },
          select: { id: true, status: true },
        });

        if (!current) {
          this.throwMyLeaveRequestNotFound();
        }

        this.throwMyLeaveRequestNotPending();
      }
    } catch (error) {
      this.handleDeleteMyLeaveError(error);
    }
  }

  async getMyTrainingResults(
    userId: number,
    query: MeTrainingResultQueryDto
  ): Promise<MeListResponse<Record<string, unknown>>> {
    const driver = await this.resolveCurrentDriver(userId);
    const where: Prisma.resultsWhereInput = {
      driver_id: driver.id,
      is_deleted: false,
      ...(query.result ? { result: query.result } : {}),
      ...(query.course_id !== undefined ? { course_id: query.course_id } : {}),
    };

    try {
      const [total, rows] = await Promise.all([
        this.prisma.results.count({ where }),
        this.prisma.results.findMany({
          where,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          select: {
            id: true,
            course_id: true,
            attempt_number: true,
            score: true,
            result: true,
            completed_at: true,
            certificate_number: true,
            created_at: true,
            courses: { select: { course_code: true, course_name: true } },
          },
        }),
      ]);

      return {
        meta: this.buildMeta(query, total),
        rows: rows.map((row) => ({
          id: row.id,
          course_id: row.course_id,
          course_code: row.courses.course_code,
          course_name: row.courses.course_name,
          attempt_number: row.attempt_number,
          score: this.toNullableNumber(row.score),
          result: row.result,
          completed_at: this.toDateOnly(row.completed_at),
          certificate_number: row.certificate_number,
          created_at: row.created_at,
        })),
      };
    } catch (error) {
      this.handleSelfServiceQueryError(error);
    }
  }

  async getMyViolations(
    userId: number,
    query: MeViolationQueryDto
  ): Promise<MeListResponse<Record<string, unknown>>> {
    const driver = await this.resolveCurrentDriver(userId);
    const where: Prisma.violationsWhereInput = {
      driver_id: driver.id,
      is_deleted: false,
      ...(query.status ? { status: query.status } : {}),
      ...(query.level ? { level: query.level } : {}),
    };

    try {
      const [total, rows] = await Promise.all([
        this.prisma.violations.count({ where }),
        this.prisma.violations.findMany({
          where,
          orderBy: [{ violation_date: 'desc' }, { id: 'desc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          select: {
            id: true,
            violation_code: true,
            violation_date: true,
            content: true,
            level: true,
            penalty_amount: true,
            status: true,
            resolved_at: true,
            created_at: true,
          },
        }),
      ]);

      return {
        meta: this.buildMeta(query, total),
        rows: rows.map((row) => ({
          id: row.id,
          violation_code: row.violation_code,
          violation_date: this.toDateOnly(row.violation_date),
          content: row.content,
          level: row.level,
          penalty_amount: this.toNumber(row.penalty_amount),
          status: row.status,
          resolved_at: this.toDateOnly(row.resolved_at),
          created_at: row.created_at,
        })),
      };
    } catch (error) {
      this.handleSelfServiceQueryError(error);
    }
  }

  async appealMyViolation(
    userId: number,
    violationId: number,
    data: AppealMyViolationDto
  ): Promise<Record<string, unknown>> {
    const reason = this.normalizeMyViolationAppealReason(data.reason);
    const driver = await this.resolveCurrentDriver(userId);

    try {
      const result = await this.prisma.violations.updateMany({
        where: {
          id: violationId,
          driver_id: driver.id,
          status: 'open',
          is_appealed: false,
          is_deleted: false,
        },
        data: {
          status: 'appealed',
          is_appealed: true,
          action: reason,
          updated_at: new Date(),
        },
      });

      if (result.count === 0) {
        const existing = await this.prisma.violations.findFirst({
          where: {
            id: violationId,
            driver_id: driver.id,
            is_deleted: false,
          },
          select: {
            id: true,
            status: true,
            is_appealed: true,
          },
        });

        if (!existing) {
          this.throwMyViolationNotFound();
        }

        this.throwMyViolationNotAppealable();
      }

      const updated = await this.prisma.violations.findFirst({
        where: {
          id: violationId,
          driver_id: driver.id,
          is_deleted: false,
        },
        select: {
          id: true,
          status: true,
          is_appealed: true,
          action: true,
          updated_at: true,
        },
      });

      if (!updated) {
        this.throwMyViolationNotFound();
      }

      return {
        id: updated.id,
        status: updated.status,
        is_appealed: updated.is_appealed,
        appeal_reason: updated.action,
        updated_at: updated.updated_at,
        message: 'Appeal submitted',
      };
    } catch (error) {
      this.handleAppealMyViolationError(error);
    }
  }

  async getMyProfileUpdateRequests(
    userId: number,
    query: MeProfileUpdateQueryDto
  ): Promise<MeListResponse<Record<string, unknown>>> {
    const driver = await this.resolveCurrentDriver(userId);
    const where: Prisma.approval_requestsWhereInput = {
      requester_id: userId,
      reference_id: driver.id,
      request_type: REQUEST_TYPE_PROFILE_UPDATE,
      ...(query.status ? { status: query.status } : {}),
    };

    try {
      const [total, rows] = await Promise.all([
        this.prisma.approval_requests.count({ where }),
        this.prisma.approval_requests.findMany({
          where,
          orderBy: [{ requested_at: 'desc' }, { id: 'desc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          select: {
            id: true,
            status: true,
            requested_at: true,
            responded_at: true,
          },
        }),
      ]);

      return {
        meta: this.buildMeta(query, total),
        rows: rows.map((row) => ({
          id: row.id,
          status: row.status,
          requested_at: row.requested_at,
          responded_at: row.responded_at,
        })),
      };
    } catch (error) {
      this.handleSelfServiceQueryError(error);
    }
  }

  async createMyProfileUpdateRequest(
    userId: number,
    data: CreateProfileUpdateRequestDto
  ): Promise<Record<string, unknown>> {
    const driver = await this.resolveCurrentDriver(userId);
    
    if (!data.phone && !data.email && !data.address && !data.emergency_contact && !data.emergency_phone) {
      throw new BadRequestException(
        buildErrorResponse('PROFILE_UPDATE_VALIDATION_FAILED', 'At least one field is required.')
      );
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.approval_requests.findFirst({
          where: {
            reference_id: driver.id,
            request_type: REQUEST_TYPE_PROFILE_UPDATE,
            status: 'pending'
          }
        });

        if (existing) {
          throw new ConflictException(
            buildErrorResponse('PROFILE_UPDATE_REQUEST_EXISTS', 'Driver already has a pending request.')
          );
        }

        const current_values = {
          phone: driver.phone,
          email: driver.email,
          address: driver.address,
          emergency_contact: driver.emergency_contact,
          emergency_phone: driver.emergency_phone
        };

        const requested_changes: Record<string, string | null> = {};
        let hasChanges = false;
        const keys = ['phone', 'email', 'address', 'emergency_contact', 'emergency_phone'] as const;
        for (const key of keys) {
          if (data[key] !== undefined) {
            requested_changes[key] = data[key] as string;
            if (data[key] !== current_values[key]) {
              hasChanges = true;
            }
          }
        }

        if (!hasChanges) {
          throw new BadRequestException(
            buildErrorResponse('PROFILE_UPDATE_NO_CHANGES_DETECTED', 'Requested values are identical to current values.')
          );
        }

        const request_note = JSON.stringify({
          version: 1,
          current_values,
          requested_changes
        });

        return tx.approval_requests.create({
          data: {
            request_type: REQUEST_TYPE_PROFILE_UPDATE,
            reference_id: driver.id,
            requester_id: userId,
            status: 'pending',
            request_note
          },
          select: {
            id: true,
            status: true,
            requested_at: true,
            request_note: true
          }
        });
      });

      return {
        id: created.id,
        status: created.status,
        requested_at: created.requested_at,
        payload: JSON.parse(created.request_note || '{}')
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        buildErrorResponse('PROFILE_UPDATE_CREATE_FAILED', 'Failed to create profile update request.')
      );
    }
  }

  async getMyProfileUpdateRequestDetail(userId: number, id: number): Promise<Record<string, unknown>> {
    try {
      const request = await this.prisma.approval_requests.findFirst({
        where: { id, requester_id: userId, request_type: REQUEST_TYPE_PROFILE_UPDATE },
        select: {
          id: true,
          status: true,
          request_note: true,
          response_note: true,
          requested_at: true,
          responded_at: true
        }
      });

      if (!request) {
        throw new NotFoundException(
          buildErrorResponse('PROFILE_UPDATE_REQUEST_NOT_FOUND', 'Request not found.')
        );
      }

      const payload = JSON.parse(request.request_note || '{}');

      return {
        id: request.id,
        status: request.status,
        requested_at: request.requested_at,
        responded_at: request.responded_at,
        response_note: request.response_note,
        current_values: payload.current_values || null,
        requested_changes: payload.requested_changes || null
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        buildErrorResponse('PROFILE_UPDATE_DETAIL_FAILED', 'Failed to get request detail.')
      );
    }
  }

  async cancelMyProfileUpdateRequest(userId: number, id: number): Promise<Record<string, unknown>> {
    try {
      const result = await this.prisma.approval_requests.updateMany({
        where: { id, requester_id: userId, request_type: REQUEST_TYPE_PROFILE_UPDATE, status: 'pending' },
        data: { status: 'cancelled', responded_at: new Date() }
      });

      if (result.count === 0) {
        const existing = await this.prisma.approval_requests.findFirst({
          where: { id, requester_id: userId, request_type: REQUEST_TYPE_PROFILE_UPDATE }
        });

        if (!existing) {
          throw new NotFoundException(
            buildErrorResponse('PROFILE_UPDATE_REQUEST_NOT_FOUND', 'Request not found.')
          );
        }

        throw new BadRequestException(
          buildErrorResponse('PROFILE_UPDATE_REQUEST_NOT_CANCELLABLE', 'Only pending requests can be cancelled.')
        );
      }

      return { message: 'Request cancelled successfully.' };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        buildErrorResponse('PROFILE_UPDATE_CANCEL_FAILED', 'Failed to cancel request.')
      );
    }
  }

  private async resolveCurrentDriver(userId: number): Promise<CurrentDriver> {
    const drivers = await this.prisma.drivers.findMany({
      where: { user_id: userId, is_deleted: false },
      take: 2,
      select: {
        id: true,
        driver_code: true,
        full_name: true,
        date_of_birth: true,
        gender: true,
        citizen_id: true,
        phone: true,
        email: true,
        address: true,
        emergency_contact: true,
        emergency_phone: true,
        status: true,
      },
    });

    if (drivers.length === 0) {
      throw new NotFoundException(
        buildErrorResponse(
          'DRIVER_PROFILE_NOT_FOUND',
          'Không tìm thấy hồ sơ tài xế liên kết với tài khoản.'
        )
      );
    }

    if (drivers.length > 1) {
      throw new ConflictException(
        buildErrorResponse(
          'DRIVER_PROFILE_LINK_CONFLICT',
          'Tài khoản đang liên kết với nhiều hồ sơ tài xế.'
        )
      );
    }

    return drivers[0];
  }

  private async findMyLeaveRequestForMutation(
    leaveId: number,
    driverId: number
  ): Promise<MyLeaveRequestRecord> {
    const leaveRequest = await this.prisma.leave_requests.findFirst({
      where: {
        id: leaveId,
        driver_id: driverId,
        is_deleted: false,
      },
      select: this.getMyLeaveRequestSelect(),
    });

    if (!leaveRequest) {
      this.throwMyLeaveRequestNotFound();
    }

    return leaveRequest;
  }

  private async findPublishedMyPayrollForCurrentDriver(
    userId: number,
    payrollId: number
  ): Promise<{ driver: CurrentDriver; payroll: MyPayrollRecord }> {
    const driver = await this.resolveCurrentDriver(userId);
    const payroll = await this.prisma.payrolls.findFirst({
      where: {
        id: payrollId,
        driver_id: driver.id,
        is_deleted: false,
        status: { in: ['approved', 'paid'] },
      },
      select: this.getMyPayrollDetailSelect(),
    });

    if (!payroll) {
      this.throwMyPayrollNotFound();
    }

    return { driver, payroll };
  }

  private async findMyScheduleAssignmentOrThrow(
    userId: number,
    assignmentId: number
  ): Promise<MyScheduleAssignmentRecord> {
    const driver = await this.resolveCurrentDriver(userId);
    const assignment = await this.prisma.driver_assignments.findFirst({
      where: {
        id: assignmentId,
        driver_id: driver.id,
        is_deleted: false,
      },
      select: this.getMyScheduleAssignmentSelect(),
    });

    if (!assignment) {
      this.throwMyAssignmentNotFound();
    }

    return assignment;
  }

  private ensureMyLeaveRequestPending(leaveRequest: { status: string }): void {
    if (leaveRequest.status !== 'pending') {
      this.throwMyLeaveRequestNotPending();
    }
  }

  private ensureMyLeaveUpdateHasEditableField(data: UpdateMyLeaveRequestDto): void {
    const hasEditableField =
      data.leave_type !== undefined ||
      data.start_date !== undefined ||
      data.end_date !== undefined ||
      data.reason !== undefined;

    if (!hasEditableField) {
      throw new BadRequestException(
        buildErrorResponse('MY_LEAVE_REQUEST_UPDATE_EMPTY', 'At least one editable field is required')
      );
    }
  }

  private getMyLeaveRequestSelect() {
    return {
      id: true,
      driver_id: true,
      leave_type: true,
      start_date: true,
      end_date: true,
      leave_days: true,
      reason: true,
      status: true,
      approved_at: true,
      rejected_reason: true,
      created_at: true,
    } satisfies Prisma.leave_requestsSelect;
  }

  private getMyScheduleAssignmentSelect() {
    return {
      id: true,
      start_datetime: true,
      end_datetime: true,
      assignment_type: true,
      status: true,
      location: true,
      task_description: true,
      notes: true,
      created_at: true,
      updated_at: true,
      work_shifts: {
        select: {
          id: true,
          shift_code: true,
          shift_name: true,
          default_start_time: true,
          default_end_time: true,
        },
      },
    } satisfies Prisma.driver_assignmentsSelect;
  }

  private getMyPayrollDetailSelect() {
    return {
      id: true,
      period_id: true,
      base_salary: true,
      trip_count: true,
      overtime_pay: true,
      allowance_total: true,
      bonus_total: true,
      penalty_total: true,
      insurance_amount: true,
      tax_amount: true,
      gross_salary: true,
      net_salary: true,
      status: true,
      paid_at: true,
      periods: {
        select: {
          id: true,
          year: true,
          month: true,
          start_date: true,
          end_date: true,
        },
      },
      payroll_items: {
        orderBy: { id: 'asc' },
        select: {
          id: true,
          item_type: true,
          description: true,
          amount: true,
          is_deduction: true,
        },
      },
    } satisfies Prisma.payrollsSelect;
  }

  private throwMyLeaveRequestNotFound(): never {
    throw new NotFoundException(
      buildErrorResponse('MY_LEAVE_REQUEST_NOT_FOUND', 'Leave request not found.')
    );
  }

  private throwMyLeaveRequestNotPending(): never {
    throw new ConflictException(
      buildErrorResponse('MY_LEAVE_REQUEST_NOT_PENDING', 'Only pending leave requests can be changed.')
    );
  }

  private throwMyPayrollNotFound(): never {
    throw new NotFoundException(
      buildErrorResponse('MY_PAYROLL_NOT_FOUND', 'Payroll not found.')
    );
  }

  private throwMyAssignmentNotFound(): never {
    throw new NotFoundException(
      buildErrorResponse('MY_ASSIGNMENT_NOT_FOUND', 'Schedule assignment not found.')
    );
  }

  private throwMyViolationNotFound(): never {
    throw new NotFoundException(
      buildErrorResponse('MY_VIOLATION_NOT_FOUND', 'Violation not found.')
    );
  }

  private throwMyViolationNotAppealable(): never {
    throw new ConflictException(
      buildErrorResponse('MY_VIOLATION_NOT_APPEALABLE', 'Violation cannot be appealed.')
    );
  }

  private validateDateRange(fromDate?: string, toDate?: string): void {
    if (!fromDate || !toDate) {
      return;
    }

    if (this.parseDateOnly(fromDate, 'from_date') > this.parseDateOnly(toDate, 'to_date')) {
      throw new BadRequestException(
        buildErrorResponse('INVALID_SELF_SERVICE_QUERY', 'Khoảng ngày không hợp lệ.', [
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

  private validateMyScheduleDateRange(dateFrom?: string, dateTo?: string): void {
    if (!dateFrom || !dateTo) {
      return;
    }

    if (this.parseMyScheduleDateOnly(dateFrom, 'date_from') > this.parseMyScheduleDateOnly(dateTo, 'date_to')) {
      throw new BadRequestException(
        buildErrorResponse('MY_SCHEDULE_DATE_RANGE_INVALID', 'Schedule date range is invalid.', [
          { field: 'date_to', message: 'date_to must be greater than or equal to date_from' },
        ])
      );
    }
  }

  private buildMyScheduleOverlapFilter(
    dateFrom?: string,
    dateTo?: string
  ): Prisma.driver_assignmentsWhereInput[] {
    const filters: Prisma.driver_assignmentsWhereInput[] = [];

    if (dateTo) {
      filters.push({
        start_datetime: { lt: this.getExclusiveScheduleEnd(dateTo) },
      });
    }

    if (dateFrom) {
      filters.push({
        end_datetime: { gt: this.parseMyScheduleDateOnly(dateFrom, 'date_from') },
      });
    }

    return filters;
  }

  private getExclusiveScheduleEnd(dateTo: string): Date {
    const date = this.parseMyScheduleDateOnly(dateTo, 'date_to');
    return new Date(date.getTime() + 24 * 60 * 60 * 1000);
  }

  private parseMyScheduleDateOnly(value: string, field: string): Date {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException(
        buildErrorResponse('MY_SCHEDULE_DATE_RANGE_INVALID', 'Schedule date is invalid.', [
          { field, message: `${field} must be a valid YYYY-MM-DD date` },
        ])
      );
    }

    return date;
  }

  private parseDateOnly(value: string, field: string): Date {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException(
        buildErrorResponse('INVALID_SELF_SERVICE_QUERY', 'Ngày không hợp lệ.', [
          { field, message: `${field} must be a valid YYYY-MM-DD date` },
        ])
      );
    }

    return date;
  }

  private mapMyScheduleAssignment(row: MyScheduleAssignmentRecord): Record<string, unknown> {
    return {
      id: row.id,
      shift: {
        id: row.work_shifts.id,
        shift_code: row.work_shifts.shift_code,
        shift_name: row.work_shifts.shift_name,
        default_start_time: this.toTimeOnly(row.work_shifts.default_start_time),
        default_end_time: this.toTimeOnly(row.work_shifts.default_end_time),
      },
      start_datetime: row.start_datetime,
      end_datetime: row.end_datetime,
      assignment_type: row.assignment_type,
      status: row.status,
      location: row.location,
      task_description: row.task_description,
      notes: row.notes,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  private buildMeta(query: MePaginationDto, total: number) {
    return {
      skip: this.getSkip(query),
      limit: this.getLimit(query),
      total,
    };
  }

  private getSkip(query: MePaginationDto): number {
    return query.skip ?? 0;
  }

  private getLimit(query: MePaginationDto): number {
    return query.limit ?? 20;
  }

  private mapMyLeaveRequest(leaveRequest: {
    id: number;
    leave_type: string;
    start_date: Date;
    end_date: Date;
    leave_days: number | null;
    reason: string | null;
    status: string;
    approved_at: Date | null;
    rejected_reason: string | null;
    created_at: Date;
  }): Record<string, unknown> {
    return {
      id: leaveRequest.id,
      leave_type: leaveRequest.leave_type,
      start_date: this.toDateOnly(leaveRequest.start_date),
      end_date: this.toDateOnly(leaveRequest.end_date),
      leave_days: leaveRequest.leave_days,
      reason: leaveRequest.reason,
      status: leaveRequest.status,
      approved_at: leaveRequest.approved_at,
      rejected_reason: leaveRequest.rejected_reason,
      created_at: leaveRequest.created_at,
    };
  }

  private mapMyPayrollDetail(payroll: MyPayrollRecord): Record<string, unknown> {
    return {
      id: payroll.id,
      period: {
        id: payroll.periods.id,
        year: payroll.periods.year,
        month: payroll.periods.month,
        period_name: this.formatPayrollPeriodName(payroll.periods),
        start_date: this.toDateOnly(payroll.periods.start_date),
        end_date: this.toDateOnly(payroll.periods.end_date),
      },
      status: payroll.status,
      base_salary: this.toNumber(payroll.base_salary),
      trip_count: payroll.trip_count,
      overtime_pay: this.toNumber(payroll.overtime_pay),
      allowance_total: this.toNumber(payroll.allowance_total),
      bonus_total: this.toNumber(payroll.bonus_total),
      penalty_total: this.toNumber(payroll.penalty_total),
      insurance_amount: this.toNumber(payroll.insurance_amount),
      tax_amount: this.toNumber(payroll.tax_amount),
      gross_salary: this.toNullableNumber(payroll.gross_salary),
      net_salary: this.toNumber(payroll.net_salary),
      paid_at: payroll.paid_at,
      items: payroll.payroll_items.map((item) => ({
        id: item.id,
        item_type: item.item_type,
        description: item.description,
        amount: this.toNumber(item.amount),
        is_deduction: item.is_deduction,
      })),
    };
  }

  private mapMyPayslipPdfData(driver: CurrentDriver, payroll: MyPayrollRecord): MyPayslipPdfData {
    return {
      driver: {
        driver_code: driver.driver_code,
        full_name: driver.full_name,
      },
      period: {
        year: payroll.periods.year,
        month: payroll.periods.month,
        period_name: this.formatPayrollPeriodName(payroll.periods),
        start_date: this.toDateOnly(payroll.periods.start_date),
        end_date: this.toDateOnly(payroll.periods.end_date),
      },
      payroll: {
        id: payroll.id,
        status: payroll.status,
        base_salary: this.toNumber(payroll.base_salary),
        trip_count: payroll.trip_count,
        overtime_pay: this.toNumber(payroll.overtime_pay),
        allowance_total: this.toNumber(payroll.allowance_total),
        bonus_total: this.toNumber(payroll.bonus_total),
        penalty_total: this.toNumber(payroll.penalty_total),
        insurance_amount: this.toNumber(payroll.insurance_amount),
        tax_amount: this.toNumber(payroll.tax_amount),
        gross_salary: this.toNullableNumber(payroll.gross_salary),
        net_salary: this.toNumber(payroll.net_salary),
        paid_at: payroll.paid_at,
      },
      items: payroll.payroll_items.map((item) => ({
        item_type: item.item_type,
        description: item.description,
        amount: this.toNumber(item.amount),
        is_deduction: item.is_deduction,
      })),
    };
  }

  private formatPayrollPeriodName(period: { month: number; year: number }): string {
    return `${period.month.toString().padStart(2, '0')}/${period.year}`;
  }

  private toNumber(value: unknown): number {
    if (value instanceof Prisma.Decimal) {
      return value.toNumber();
    }

    if (typeof value === 'object' && value !== null && 'toNumber' in value) {
      return (value as { toNumber: () => number }).toNumber();
    }

    return Number(value ?? 0);
  }

  private toNullableNumber(value: unknown | null): number | null {
    return value === null || value === undefined ? null : this.toNumber(value);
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

  private normalizeNullableString(value?: string | null): string | null {
    const normalized = value?.trim();
    return normalized || null;
  }

  private normalizeMyViolationAppealReason(value: string): string {
    const normalized = value?.trim();
    if (!normalized) {
      throw new BadRequestException(
        buildErrorResponse('MY_VIOLATION_APPEAL_REASON_REQUIRED', 'Appeal reason is required.')
      );
    }

    if (normalized.length > 255) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'reason', message: 'reason must be at most 255 characters' },
        ])
      );
    }

    return normalized;
  }

  private handleSelfServiceQueryError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('SELF_SERVICE_QUERY_FAILED', 'Không thể tải dữ liệu cá nhân.')
    );
  }

  private handleCreateMyLeaveError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    const message = error instanceof Error ? error.message.toLowerCase() : '';
    if (
      message.includes('trùng') ||
      message.includes('trung') ||
      message.includes('overlap') ||
      message.includes('khoảng thời gian') ||
      message.includes('khoang thoi gian')
    ) {
      throw new ConflictException(
        buildErrorResponse('LEAVE_DATE_OVERLAP', 'Bạn đã có đơn nghỉ trong khoảng thời gian này.')
      );
    }

    throw new InternalServerErrorException(
      buildErrorResponse('CREATE_MY_LEAVE_REQUEST_FAILED', 'Không thể tạo đơn nghỉ phép.')
    );
  }

  private handleUpdateMyLeaveError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    const message = error instanceof Error ? error.message.toLowerCase() : '';
    if (
      message.includes('trÃ¹ng') ||
      message.includes('trung') ||
      message.includes('overlap') ||
      message.includes('khoáº£ng thá»i gian') ||
      message.includes('khoang thoi gian')
    ) {
      throw new ConflictException(
        buildErrorResponse('LEAVE_DATE_OVERLAP', 'You already have a leave request in this date range.')
      );
    }

    throw new InternalServerErrorException(
      buildErrorResponse('UPDATE_MY_LEAVE_REQUEST_FAILED', 'Failed to update leave request.')
    );
  }

  private handleDeleteMyLeaveError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('DELETE_MY_LEAVE_REQUEST_FAILED', 'Failed to delete leave request.')
    );
  }

  private handleGetMyPayrollError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('GET_MY_PAYROLL_FAILED', 'Failed to load payroll detail.')
    );
  }

  private handleGetMyScheduleError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('GET_MY_SCHEDULE_FAILED', 'Failed to load schedule.')
    );
  }

  private handleGetMyAssignmentError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('GET_MY_ASSIGNMENT_FAILED', 'Failed to load schedule assignment.')
    );
  }

  private handleGetMyPayslipError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('GET_MY_PAYSLIP_FAILED', 'Failed to generate payslip PDF.')
    );
  }

  private handleAppealMyViolationError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('APPEAL_MY_VIOLATION_FAILED', 'Failed to appeal violation.')
    );
  }

  private toDateOnly(value: Date): string;
  private toDateOnly(value: Date | null): string | null;
  private toDateOnly(value: Date | null): string | null {
    return value ? value.toISOString().slice(0, 10) : null;
  }

  private maskCitizenId(value: string | null): string | null {
    if (!value) {
      return null;
    }

    const visibleCharacters = Math.min(4, value.length);
    return `${'*'.repeat(value.length - visibleCharacters)}${value.slice(-visibleCharacters)}`;
  }

  async getMyNotifications(userId: number, query: MeNotificationQueryDto) {
    return this.notificationsService.list(userId, query.skip, query.limit, query.is_read);
  }

  async getMyUnreadNotificationCount(userId: number) {
    return this.notificationsService.unreadCount(userId);
  }

  async markMyNotificationAsRead(userId: number, id: string) {
    return this.notificationsService.markAsRead(userId, id);
  }

  async markAllMyNotificationsAsRead(userId: number) {
    return this.notificationsService.markAllAsRead(userId);
  }
}
