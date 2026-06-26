import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { buildErrorResponse } from '../../common/utils/error-response';
import { PayrollPeriodQueryDto } from './dto/payroll-period-query.dto';
import { CreatePayrollPeriodDto } from './dto/create-payroll-period.dto';
import { UpdatePayrollPeriodDto } from './dto/update-payroll-period.dto';
import { PayrollPeriodResponseDto } from './dto/payroll-period-response.dto';

const PERIOD_STATUSES = ['open', 'processing', 'closed', 'paid'] as const;

type PayrollPeriodRecord = {
  id: number;
  month: number;
  year: number;
  start_date: Date;
  end_date: Date;
  status: string;
  total_drivers_paid: number | null;
  closed_at: Date | null;
  closed_by: number | null;
  created_at: Date | null;
};

type EffectivePeriodValues = {
  month: number;
  year: number;
  start_date: Date;
  end_date: Date;
  status: string;
};

@Injectable()
export class PayrollPeriodsService {
  constructor(private prisma: PrismaService) {}

  async listPeriods(query: PayrollPeriodQueryDto): Promise<PayrollPeriodResponseDto[]> {
    const where: Prisma.periodsWhereInput = {};

    if (query.month !== undefined) {
      where.month = query.month;
    }

    if (query.year !== undefined) {
      where.year = query.year;
    }

    if (query.status) {
      where.status = query.status;
    }

    const periods = await this.prisma.periods.findMany({
      where,
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { id: 'desc' }],
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
    });

    return periods.map((period) => this.toPeriodResponse(period));
  }

  async getPeriodById(id: number): Promise<PayrollPeriodResponseDto> {
    const period = await this.findPeriodOrThrow(id);
    return this.toPeriodResponse(period);
  }

  async createPeriod(data: CreatePayrollPeriodDto, _userId: number): Promise<PayrollPeriodResponseDto> {
    const effective = this.getEffectiveValuesForCreate(data);
    this.validatePeriodValues(effective);
    await this.checkDuplicatePeriod(null, effective.month, effective.year);

    try {
      const period = await this.prisma.periods.create({
        data: {
          month: effective.month,
          year: effective.year,
          start_date: effective.start_date,
          end_date: effective.end_date,
          status: effective.status,
        },
      });

      return this.toPeriodResponse(period);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async updatePeriod(id: number, data: UpdatePayrollPeriodDto, _userId: number): Promise<PayrollPeriodResponseDto> {
    const existing = await this.findPeriodOrThrow(id);
    this.ensureCanUpdatePeriod(existing, data);

    const effective = this.getEffectiveValuesForUpdate(existing, data);
    this.validatePeriodValues(effective);

    if (data.month !== undefined || data.year !== undefined) {
      await this.checkDuplicatePeriod(id, effective.month, effective.year);
    }

    try {
      const updated = await this.prisma.periods.update({
        where: { id },
        data: {
          month: data.month ?? undefined,
          year: data.year ?? undefined,
          start_date: data.start_date ? this.parseDateOnly(data.start_date, 'start_date') : undefined,
          end_date: data.end_date ? this.parseDateOnly(data.end_date, 'end_date') : undefined,
          status: data.status ?? undefined,
        },
      });

      return this.toPeriodResponse(updated);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async deletePeriod(id: number): Promise<void> {
    const period = await this.findPeriodOrThrow(id);

    if (period.status !== 'open') {
      throw new ConflictException(
        buildErrorResponse('PERIOD_ALREADY_CLOSED', 'Only open payroll periods can be deleted')
      );
    }

    const payrollCount = await this.prisma.payrolls.count({
      where: { period_id: id },
    });

    if (payrollCount > 0) {
      throw new ConflictException(
        buildErrorResponse('PERIOD_HAS_PAYROLLS', 'Payroll period has linked payroll records')
      );
    }

    try {
      await this.prisma.periods.delete({
        where: { id },
      });
    } catch (error) {
      this.handleDeleteError(error);
    }
  }

  async closePeriod(id: number, userId: number): Promise<PayrollPeriodResponseDto> {
    const period = await this.findPeriodOrThrow(id);

    if (period.status !== 'open') {
      throw new ConflictException(
        buildErrorResponse('PERIOD_ALREADY_CLOSED', 'Payroll period is not open')
      );
    }

    const pendingCount = await this.prisma.payrolls.count({
      where: {
        period_id: id,
        status: { in: ['draft', 'pending'] },
        is_deleted: false,
      },
    });

    if (pendingCount > 0) {
      throw new ConflictException(
        buildErrorResponse('PERIOD_HAS_PENDING_PAYROLLS', 'Payroll period has pending payroll records')
      );
    }

    try {
      await this.prisma.$executeRaw`EXEC payroll.usp_ClosePayrollPeriod ${id}, ${userId}`;
    } catch (error) {
      this.handleCloseProcedureError(error);
    }

    const closed = await this.findPeriodOrThrow(id);
    return this.toPeriodResponse(closed);
  }

  private async findPeriodOrThrow(id: number): Promise<PayrollPeriodRecord> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'id', message: 'id must be a positive integer' },
        ])
      );
    }

    const period = await this.prisma.periods.findUnique({
      where: { id },
    });

    if (!period) {
      throw new NotFoundException(
        buildErrorResponse('PERIOD_NOT_FOUND', 'Payroll period not found')
      );
    }

    return period;
  }

  private async checkDuplicatePeriod(
    periodId: number | null,
    month: number,
    year: number
  ): Promise<void> {
    const existing = periodId
      ? await this.prisma.periods.findFirst({
          where: {
            month,
            year,
            id: { not: periodId },
          },
        })
      : await this.prisma.periods.findUnique({
          where: {
            month_year: {
              month,
              year,
            },
          },
        });

    if (existing) {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_PERIOD', 'Payroll period already exists')
      );
    }
  }

  private getEffectiveValuesForCreate(data: CreatePayrollPeriodDto): EffectivePeriodValues {
    return {
      month: data.month,
      year: data.year,
      start_date: this.parseDateOnly(data.start_date, 'start_date'),
      end_date: this.parseDateOnly(data.end_date, 'end_date'),
      status: data.status ?? 'open',
    };
  }

  private getEffectiveValuesForUpdate(
    existing: PayrollPeriodRecord,
    data: UpdatePayrollPeriodDto
  ): EffectivePeriodValues {
    return {
      month: data.month ?? existing.month,
      year: data.year ?? existing.year,
      start_date: data.start_date ? this.parseDateOnly(data.start_date, 'start_date') : existing.start_date,
      end_date: data.end_date ? this.parseDateOnly(data.end_date, 'end_date') : existing.end_date,
      status: data.status ?? existing.status,
    };
  }

  private ensureCanUpdatePeriod(existing: PayrollPeriodRecord, data: UpdatePayrollPeriodDto): void {
    if (
      (existing.status === 'closed' || existing.status === 'paid') &&
      (data.month !== undefined ||
        data.year !== undefined ||
        data.start_date !== undefined ||
        data.end_date !== undefined)
    ) {
      throw new ConflictException(
        buildErrorResponse('INVALID_PERIOD_STATUS', 'Closed or paid payroll periods cannot change dates')
      );
    }
  }

  private validatePeriodValues(values: EffectivePeriodValues): void {
    if (!Number.isInteger(values.month) || values.month < 1 || values.month > 12) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'month', message: 'month must be between 1 and 12' },
        ])
      );
    }

    if (!Number.isInteger(values.year) || values.year < 2020) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'year', message: 'year must be greater than or equal to 2020' },
        ])
      );
    }

    if (!PERIOD_STATUSES.includes(values.status as (typeof PERIOD_STATUSES)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_PERIOD_STATUS', 'Invalid payroll period status', [
          { field: 'status', message: 'status must be open, processing, closed, or paid' },
        ])
      );
    }

    if (values.end_date <= values.start_date) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_PERIOD_DATE', 'Invalid payroll period date range', [
          { field: 'end_date', message: 'end_date must be greater than start_date' },
        ])
      );
    }
  }

  private parseDateOnly(value: string, field: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} must use YYYY-MM-DD format` },
        ])
      );
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} is invalid` },
        ])
      );
    }

    return date;
  }

  private handlePrismaError(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_PERIOD', 'Payroll period already exists')
      );
    }
  }

  private handleDeleteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      throw new ConflictException(
        buildErrorResponse('PERIOD_HAS_PAYROLLS', 'Payroll period has linked payroll records')
      );
    }

    throw error;
  }

  private handleCloseProcedureError(error: unknown): never {
    const message = error instanceof Error ? error.message.toLowerCase() : '';

    if (message.includes('open')) {
      throw new ConflictException(
        buildErrorResponse('PERIOD_ALREADY_CLOSED', 'Payroll period is not open')
      );
    }

    if (message.includes('pending') || message.includes('draft')) {
      throw new ConflictException(
        buildErrorResponse('PERIOD_HAS_PENDING_PAYROLLS', 'Payroll period has pending payroll records')
      );
    }

    throw new InternalServerErrorException(
      buildErrorResponse('INTERNAL_SERVER_ERROR', 'Failed to close payroll period')
    );
  }

  private toPeriodResponse(period: PayrollPeriodRecord): PayrollPeriodResponseDto {
    return {
      id: period.id,
      month: period.month,
      year: period.year,
      start_date: this.toDateOnly(period.start_date),
      end_date: this.toDateOnly(period.end_date),
      status: period.status,
      total_drivers_paid: period.total_drivers_paid ?? 0,
      closed_at: period.closed_at,
      closed_by: period.closed_by,
      created_at: period.created_at,
    };
  }

  private toDateOnly(value: Date): string {
    return value.toISOString().slice(0, 10);
  }
}
