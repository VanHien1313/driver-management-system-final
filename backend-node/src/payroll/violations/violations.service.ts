import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { buildErrorResponse } from '../../common/utils/error-response';
import { ViolationQueryDto } from './dto/violation-query.dto';
import { CreateViolationDto } from './dto/create-violation.dto';
import { UpdateViolationDto } from './dto/update-violation.dto';
import { AppealViolationDto } from './dto/appeal-violation.dto';
import { ResolveViolationDto } from './dto/resolve-violation.dto';
import { ViolationResponseDto } from './dto/violation-response.dto';

const VIOLATION_LEVELS = ['light', 'medium', 'severe'] as const;
const VIOLATION_STATUSES = ['open', 'resolved', 'appealed', 'dismissed'] as const;

type ViolationRecord = {
  id: number;
  driver_id: number;
  violation_code: string | null;
  violation_date: Date;
  content: string;
  level: string;
  penalty_amount: Prisma.Decimal;
  action: string | null;
  status: string;
  resolved_at: Date | null;
  is_appealed: boolean;
  created_at: Date | null;
  updated_at: Date | null;
  created_by: number | null;
};

type EffectiveViolationValues = {
  driver_id: number;
  violation_date: Date;
  content: string;
  level: string;
  penalty_amount: number;
  status: string;
  is_appealed: boolean;
};

@Injectable()
export class ViolationsService {
  constructor(private prisma: PrismaService, private notificationsService: NotificationsService) {}

  async listViolations(query: ViolationQueryDto): Promise<ViolationResponseDto[]> {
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

    if (query.is_appealed !== undefined) {
      where.is_appealed = query.is_appealed;
    }

    if (query.from_date || query.to_date) {
      const violationDate: Prisma.DateTimeFilter<'violations'> = {};
      if (query.from_date) {
        violationDate.gte = this.parseDateOnly(query.from_date, 'from_date');
      }
      if (query.to_date) {
        violationDate.lte = this.parseDateOnly(query.to_date, 'to_date');
      }
      if (violationDate.gte && violationDate.lte && violationDate.gte > violationDate.lte) {
        throw new BadRequestException(
          buildErrorResponse('INVALID_VIOLATION_DATE', 'Invalid violation date range', [
            { field: 'to_date', message: 'to_date must be greater than or equal to from_date' },
          ])
        );
      }
      where.violation_date = violationDate;
    }

    const violations = await this.prisma.violations.findMany({
      where,
      orderBy: [{ violation_date: 'desc' }, { id: 'desc' }],
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
    });

    return violations.map((violation) => this.toViolationResponse(violation));
  }

  async getViolationById(id: number): Promise<ViolationResponseDto> {
    const violation = await this.findViolationOrThrow(id);
    return this.toViolationResponse(violation);
  }

  async createViolation(data: CreateViolationDto, userId: number): Promise<ViolationResponseDto> {
    await this.ensureDriverExists(data.driver_id);

    const effective = this.getEffectiveValuesForCreate(data);
    this.validateViolationValues(effective);

    const violation = await this.prisma.violations.create({
      data: {
        driver_id: data.driver_id,
        violation_code: data.violation_code ?? null,
        violation_date: effective.violation_date,
        content: data.content,
        level: data.level,
        penalty_amount: data.penalty_amount,
        action: data.action ?? null,
        status: data.status ?? 'open',
        is_appealed: data.is_appealed ?? false,
        created_by: userId,
      },
    });

    return this.toViolationResponse(violation);
  }

  async updateViolation(id: number, data: UpdateViolationDto, _userId: number): Promise<ViolationResponseDto> {
    const existing = await this.findViolationOrThrow(id);

    if (data.driver_id !== undefined) {
      await this.ensureDriverExists(data.driver_id);
    }

    const effective = this.getEffectiveValuesForUpdate(existing, data);
    this.validateViolationValues(effective);

    const updated = await this.prisma.violations.update({
      where: { id },
      data: {
        driver_id: data.driver_id ?? undefined,
        violation_code: data.violation_code === undefined ? undefined : data.violation_code,
        violation_date: data.violation_date ? this.parseDateOnly(data.violation_date, 'violation_date') : undefined,
        content: data.content ?? undefined,
        level: data.level ?? undefined,
        penalty_amount: data.penalty_amount ?? undefined,
        action: data.action === undefined ? undefined : data.action,
        status: data.status ?? undefined,
        is_appealed: data.is_appealed ?? undefined,
        updated_at: new Date(),
      },
    });

    if (existing.is_appealed) {
      if (existing.status === 'appealed' && data.status === 'dismissed') {
        const driver = await this.prisma.drivers.findFirst({ where: { id: updated.driver_id }, select: { user_id: true } });
        if (driver?.user_id) {
          await this.notificationsService.create({
            recipientId: driver.user_id,
            type: 'VIOLATION_APPEAL_APPROVED',
            title: 'Violation Appeal Approved',
            message: 'Đơn khiếu nại vi phạm của bạn đã được chấp nhận.',
            reference: { type: 'violation', id: updated.id }
          });
        }
      } else if (existing.status === 'appealed' && data.status === 'resolved') {
        const driver = await this.prisma.drivers.findFirst({ where: { id: updated.driver_id }, select: { user_id: true } });
        if (driver?.user_id) {
          await this.notificationsService.create({
            recipientId: driver.user_id,
            type: 'VIOLATION_APPEAL_REJECTED',
            title: 'Violation Appeal Rejected',
            message: 'Đơn khiếu nại vi phạm của bạn đã bị từ chối.',
            reference: { type: 'violation', id: updated.id }
          });
        }
      }
    }

    return this.toViolationResponse(updated);
  }

  async softDeleteViolation(id: number, _userId: number): Promise<void> {
    await this.findViolationOrThrow(id);

    await this.prisma.violations.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
      },
    });
  }

  async appealViolation(id: number, data: AppealViolationDto, _userId: number): Promise<ViolationResponseDto> {
    const violation = await this.findViolationOrThrow(id);

    if (violation.status === 'resolved') {
      throw new ConflictException(
        buildErrorResponse('VIOLATION_ALREADY_RESOLVED', 'Violation is already resolved')
      );
    }

    const updated = await this.prisma.violations.update({
      where: { id },
      data: {
        is_appealed: true,
        status: 'appealed',
        action: data.action === undefined ? undefined : data.action,
        updated_at: new Date(),
      },
    });

    return this.toViolationResponse(updated);
  }

  async resolveViolation(id: number, data: ResolveViolationDto, _userId: number): Promise<ViolationResponseDto> {
    const violation = await this.findViolationOrThrow(id);

    if (violation.status === 'resolved') {
      throw new ConflictException(
        buildErrorResponse('VIOLATION_ALREADY_RESOLVED', 'Violation is already resolved')
      );
    }

    const resolvedAt = data.resolved_at
      ? this.parseDateOnly(data.resolved_at, 'resolved_at')
      : new Date();

    const updated = await this.prisma.violations.update({
      where: { id },
      data: {
        status: 'resolved',
        resolved_at: resolvedAt,
        action: data.action === undefined ? undefined : data.action,
        updated_at: new Date(),
      },
    });

    if (violation.is_appealed && violation.status === 'appealed') {
      const driver = await this.prisma.drivers.findFirst({ where: { id: updated.driver_id }, select: { user_id: true } });
      if (driver?.user_id) {
        await this.notificationsService.create({
          recipientId: driver.user_id,
          type: 'VIOLATION_APPEAL_REJECTED',
          title: 'Violation Appeal Rejected',
          message: 'Đơn khiếu nại vi phạm của bạn đã bị từ chối.',
          reference: { type: 'violation', id: updated.id }
        });
      }
    }

    return this.toViolationResponse(updated);
  }

  private async ensureDriverExists(driverId: number): Promise<void> {
    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'Driver not found')
      );
    }
  }

  private async findViolationOrThrow(id: number): Promise<ViolationRecord> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'id', message: 'id must be a positive integer' },
        ])
      );
    }

    const violation = await this.prisma.violations.findFirst({
      where: { id, is_deleted: false },
    });

    if (!violation) {
      throw new NotFoundException(
        buildErrorResponse('VIOLATION_NOT_FOUND', 'Violation not found')
      );
    }

    return violation;
  }

  private getEffectiveValuesForCreate(data: CreateViolationDto): EffectiveViolationValues {
    return {
      driver_id: data.driver_id,
      violation_date: this.parseDateOnly(data.violation_date, 'violation_date'),
      content: data.content,
      level: data.level,
      penalty_amount: data.penalty_amount,
      status: data.status ?? 'open',
      is_appealed: data.is_appealed ?? false,
    };
  }

  private getEffectiveValuesForUpdate(
    existing: ViolationRecord,
    data: UpdateViolationDto
  ): EffectiveViolationValues {
    return {
      driver_id: data.driver_id ?? existing.driver_id,
      violation_date: data.violation_date
        ? this.parseDateOnly(data.violation_date, 'violation_date')
        : existing.violation_date,
      content: data.content ?? existing.content,
      level: data.level ?? existing.level,
      penalty_amount: data.penalty_amount ?? existing.penalty_amount.toNumber(),
      status: data.status ?? existing.status,
      is_appealed: data.is_appealed ?? existing.is_appealed,
    };
  }

  private validateViolationValues(values: EffectiveViolationValues): void {
    if (!Number.isInteger(values.driver_id) || values.driver_id <= 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'driver_id', message: 'driver_id must be a positive integer' },
        ])
      );
    }

    if (!values.content || values.content.trim().length === 0 || values.content.length > 500) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'content', message: 'content is required and must be at most 500 characters' },
        ])
      );
    }

    if (!VIOLATION_LEVELS.includes(values.level as (typeof VIOLATION_LEVELS)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_VIOLATION_LEVEL', 'Invalid violation level', [
          { field: 'level', message: 'level must be light, medium, or severe' },
        ])
      );
    }

    if (!VIOLATION_STATUSES.includes(values.status as (typeof VIOLATION_STATUSES)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_VIOLATION_STATUS', 'Invalid violation status', [
          { field: 'status', message: 'status must be open, resolved, appealed, or dismissed' },
        ])
      );
    }

    if (!Number.isFinite(values.penalty_amount) || values.penalty_amount < 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_PENALTY_AMOUNT', 'Invalid penalty amount', [
          { field: 'penalty_amount', message: 'penalty_amount must be greater than or equal to 0' },
        ])
      );
    }
  }

  private parseDateOnly(value: string, field: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_VIOLATION_DATE', 'Invalid violation date', [
          { field, message: `${field} must use YYYY-MM-DD format` },
        ])
      );
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_VIOLATION_DATE', 'Invalid violation date', [
          { field, message: `${field} is invalid` },
        ])
      );
    }

    return date;
  }

  private toViolationResponse(violation: ViolationRecord): ViolationResponseDto {
    return {
      id: violation.id,
      driver_id: violation.driver_id,
      violation_code: violation.violation_code,
      violation_date: this.toDateOnly(violation.violation_date),
      content: violation.content,
      level: violation.level,
      penalty_amount: violation.penalty_amount.toNumber(),
      action: violation.action,
      status: violation.status,
      resolved_at: violation.resolved_at,
      is_appealed: violation.is_appealed,
      created_at: violation.created_at,
      updated_at: violation.updated_at,
      created_by: violation.created_by,
    };
  }

  private toDateOnly(value: Date): string {
    return value.toISOString().slice(0, 10);
  }
}
