import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { buildErrorResponse } from '../common/utils/error-response';
import { PrismaService } from '../database/prisma.service';
import { CreateDriverAssignmentDto } from './dto/create-driver-assignment.dto';
import { DriverAssignmentQueryDto } from './dto/driver-assignment-query.dto';
import { DriverAssignmentResponseDto } from './dto/driver-assignment-response.dto';
import { UpdateDriverAssignmentDto } from './dto/update-driver-assignment.dto';

const ASSIGNMENT_TYPES = ['shift', 'standby', 'training', 'admin', 'other'] as const;
const ASSIGNMENT_STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
const ASSIGNABLE_DRIVER_STATUSES = ['active', 'probation'] as const;
const TERMINAL_STATUSES = ['completed', 'cancelled'] as const;

type DriverAssignmentRecord = Prisma.driver_assignmentsGetPayload<{
  include: {
    drivers: { select: { id: true; driver_code: true; full_name: true } };
    work_shifts: { select: { id: true; shift_code: true; shift_name: true } };
  };
}>;

type DriverAssignmentListResponse = {
  meta: {
    skip: number;
    limit: number;
    total: number;
  };
  rows: DriverAssignmentResponseDto[];
};

type EffectiveDriverAssignmentValues = {
  driver_id: number;
  shift_id: number;
  start_datetime: Date;
  end_datetime: Date;
  assignment_type: string;
  status: string;
  location: string | null;
  task_description: string | null;
  notes: string | null;
};

type LockedAssignmentRow = {
  id: number;
  driver_id: number;
  shift_id: number;
  start_datetime: Date;
  end_datetime: Date;
  assignment_type: string;
  status: string;
  location: string | null;
  task_description: string | null;
  notes: string | null;
};

@Injectable()
export class DriverAssignmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async listDriverAssignments(
    query: DriverAssignmentQueryDto
  ): Promise<DriverAssignmentListResponse> {
    const where = this.buildListWhere(query);

    try {
      const [total, rows] = await Promise.all([
        this.prisma.driver_assignments.count({ where }),
        this.prisma.driver_assignments.findMany({
          where,
          orderBy: [{ start_datetime: 'desc' }, { id: 'desc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          include: this.getDriverAssignmentInclude(),
        }),
      ]);

      return {
        meta: {
          skip: this.getSkip(query),
          limit: this.getLimit(query),
          total,
        },
        rows: rows.map((row) => this.toDriverAssignmentResponse(row)),
      };
    } catch (error) {
      this.handleListError(error);
    }
  }

  async getDriverAssignment(id: number): Promise<DriverAssignmentResponseDto> {
    try {
      const assignment = await this.findDriverAssignmentOrThrow(id);
      return this.toDriverAssignmentResponse(assignment);
    } catch (error) {
      this.handleGetError(error);
    }
  }

  async createDriverAssignment(
    data: CreateDriverAssignmentDto,
    assignedBy: number
  ): Promise<DriverAssignmentResponseDto> {
    const effective = this.getEffectiveValuesForCreate(data);
    this.validateEffectiveValues(effective);

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.ensureDriverAssignable(tx, effective.driver_id);
        await this.ensureShiftAssignable(tx, effective.shift_id);
        await this.ensureNoApprovedLeaveConflict(tx, effective);
        await this.ensureNoAssignmentOverlap(tx, effective, null);

        const created = await tx.driver_assignments.create({
          data: {
            ...effective,
            assigned_by: assignedBy,
          },
          include: this.getDriverAssignmentInclude(),
        });

        return this.toDriverAssignmentResponse(created);
      });
    } catch (error) {
      this.handleCreateError(error);
    }
  }

  async updateDriverAssignment(
    id: number,
    data: UpdateDriverAssignmentDto
  ): Promise<DriverAssignmentResponseDto> {
    this.ensureUpdateHasEditableField(data);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await this.lockDriverAssignmentOrThrow(tx, id);
        const effective = this.getEffectiveValuesForUpdate(existing, data);
        this.validateEffectiveValues(effective);
        this.validateStatusTransition(existing.status, effective.status);

        await this.ensureDriverAssignable(tx, effective.driver_id);
        await this.ensureShiftAssignable(tx, effective.shift_id);

        if (effective.status !== 'cancelled') {
          await this.ensureNoApprovedLeaveConflict(tx, effective);
          await this.ensureNoAssignmentOverlap(tx, effective, id);
        }

        const result = await tx.driver_assignments.updateMany({
          where: {
            id,
            is_deleted: false,
            status: existing.status,
          },
          data: {
            driver_id: data.driver_id === undefined ? undefined : effective.driver_id,
            shift_id: data.shift_id === undefined ? undefined : effective.shift_id,
            start_datetime:
              data.start_datetime === undefined ? undefined : effective.start_datetime,
            end_datetime: data.end_datetime === undefined ? undefined : effective.end_datetime,
            assignment_type:
              data.assignment_type === undefined ? undefined : effective.assignment_type,
            status: data.status === undefined ? undefined : effective.status,
            location: data.location === undefined ? undefined : effective.location,
            task_description:
              data.task_description === undefined ? undefined : effective.task_description,
            notes: data.notes === undefined ? undefined : effective.notes,
            updated_at: new Date(),
          },
        });

        if (result.count === 0) {
          this.throwDriverAssignmentStatusInvalid();
        }

        const updated = await tx.driver_assignments.findFirst({
          where: { id, is_deleted: false },
          include: this.getDriverAssignmentInclude(),
        });

        if (!updated) {
          this.throwDriverAssignmentNotFound();
        }

        return this.toDriverAssignmentResponse(updated);
      });
    } catch (error) {
      this.handleUpdateError(error);
    }
  }

  async softDeleteDriverAssignment(id: number): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        this.validateId(id);

        const affectedRows = await tx.$executeRaw`
          UPDATE [core].[driver_assignments]
          SET
            [is_deleted] = 1,
            [deleted_at] = SYSDATETIME(),
            [updated_at] = SYSDATETIME()
          WHERE [id] = ${id}
            AND [is_deleted] = 0
            AND [status] IN (N'scheduled', N'cancelled')
        `;

        if (affectedRows > 0) {
          return;
        }

        const existing = await tx.driver_assignments.findFirst({
          where: { id, is_deleted: false },
          select: { id: true, status: true },
        });

        if (!existing) {
          this.throwDriverAssignmentNotFound();
        }

        if (['in_progress', 'completed'].includes(existing.status)) {
          this.throwDriverAssignmentNotDeletable();
        }

        this.throwDriverAssignmentNotDeletable();
      });
    } catch (error) {
      this.handleDeleteError(error);
    }
  }

  private buildListWhere(query: DriverAssignmentQueryDto): Prisma.driver_assignmentsWhereInput {
    const where: Prisma.driver_assignmentsWhereInput = { is_deleted: false };

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }

    if (query.shift_id !== undefined) {
      where.shift_id = query.shift_id;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.assignment_type) {
      where.assignment_type = query.assignment_type;
    }

    if (query.date_from) {
      where.start_datetime = {
        ...(typeof where.start_datetime === 'object' && where.start_datetime !== null
          ? where.start_datetime
          : {}),
        gte: this.parseDateTime(query.date_from, 'date_from'),
      };
    }

    if (query.date_to) {
      where.end_datetime = {
        ...(typeof where.end_datetime === 'object' && where.end_datetime !== null
          ? where.end_datetime
          : {}),
        lte: this.parseDateTime(query.date_to, 'date_to'),
      };
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { location: { contains: search } },
        { task_description: { contains: search } },
        { notes: { contains: search } },
        { drivers: { driver_code: { contains: search } } },
        { drivers: { full_name: { contains: search } } },
        { work_shifts: { shift_code: { contains: search } } },
        { work_shifts: { shift_name: { contains: search } } },
      ];
    }

    return where;
  }

  private getEffectiveValuesForCreate(
    data: CreateDriverAssignmentDto
  ): EffectiveDriverAssignmentValues {
    return {
      driver_id: data.driver_id,
      shift_id: data.shift_id,
      start_datetime: this.parseDateTime(data.start_datetime, 'start_datetime'),
      end_datetime: this.parseDateTime(data.end_datetime, 'end_datetime'),
      assignment_type: this.normalizeAssignmentType(data.assignment_type),
      status: data.status ? this.normalizeCreateStatus(data.status) : 'scheduled',
      location: this.normalizeNullableString(data.location),
      task_description: this.normalizeNullableString(data.task_description),
      notes: this.normalizeNullableString(data.notes),
    };
  }

  private getEffectiveValuesForUpdate(
    existing: LockedAssignmentRow,
    data: UpdateDriverAssignmentDto
  ): EffectiveDriverAssignmentValues {
    return {
      driver_id: data.driver_id ?? existing.driver_id,
      shift_id: data.shift_id ?? existing.shift_id,
      start_datetime:
        data.start_datetime === undefined
          ? existing.start_datetime
          : this.parseDateTime(data.start_datetime, 'start_datetime'),
      end_datetime:
        data.end_datetime === undefined
          ? existing.end_datetime
          : this.parseDateTime(data.end_datetime, 'end_datetime'),
      assignment_type:
        data.assignment_type === undefined
          ? existing.assignment_type
          : this.normalizeAssignmentType(data.assignment_type),
      status:
        data.status === undefined
          ? existing.status
          : this.normalizeUpdateStatus(data.status),
      location:
        data.location === undefined ? existing.location : this.normalizeNullableString(data.location),
      task_description:
        data.task_description === undefined
          ? existing.task_description
          : this.normalizeNullableString(data.task_description),
      notes: data.notes === undefined ? existing.notes : this.normalizeNullableString(data.notes),
    };
  }

  private validateEffectiveValues(values: EffectiveDriverAssignmentValues): void {
    if (values.start_datetime >= values.end_datetime) {
      throw new UnprocessableEntityException(
        buildErrorResponse('DRIVER_ASSIGNMENT_TIME_INVALID', 'start_datetime must be before end_datetime.')
      );
    }
  }

  private validateStatusTransition(currentStatus: string, nextStatus: string): void {
    if (TERMINAL_STATUSES.includes(currentStatus as (typeof TERMINAL_STATUSES)[number])) {
      this.throwDriverAssignmentStatusInvalid();
    }

    const allowed: Record<string, string[]> = {
      scheduled: ['scheduled', 'in_progress', 'cancelled'],
      in_progress: ['in_progress', 'completed', 'cancelled'],
    };

    if (!allowed[currentStatus]?.includes(nextStatus)) {
      this.throwDriverAssignmentStatusInvalid();
    }
  }

  private ensureUpdateHasEditableField(data: UpdateDriverAssignmentDto): void {
    const hasEditableField =
      data.driver_id !== undefined ||
      data.shift_id !== undefined ||
      data.start_datetime !== undefined ||
      data.end_datetime !== undefined ||
      data.assignment_type !== undefined ||
      data.status !== undefined ||
      data.location !== undefined ||
      data.task_description !== undefined ||
      data.notes !== undefined;

    if (!hasEditableField) {
      throw new BadRequestException(
        buildErrorResponse(
          'DRIVER_ASSIGNMENT_UPDATE_EMPTY',
          'At least one editable field is required.'
        )
      );
    }
  }

  private async ensureDriverAssignable(
    tx: Prisma.TransactionClient,
    driverId: number
  ): Promise<void> {
    const driver = await tx.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
      select: { id: true, status: true },
    });

    if (!driver) {
      throw new NotFoundException(buildErrorResponse('DRIVER_NOT_FOUND', 'Driver not found.'));
    }

    if (!ASSIGNABLE_DRIVER_STATUSES.includes(driver.status as (typeof ASSIGNABLE_DRIVER_STATUSES)[number])) {
      throw new ConflictException(
        buildErrorResponse('DRIVER_NOT_ASSIGNABLE', 'Driver is not assignable.')
      );
    }
  }

  private async ensureShiftAssignable(
    tx: Prisma.TransactionClient,
    shiftId: number
  ): Promise<void> {
    const shift = await tx.work_shifts.findFirst({
      where: { id: shiftId, is_deleted: false },
      select: { id: true, is_active: true },
    });

    if (!shift) {
      throw new NotFoundException(
        buildErrorResponse('WORK_SHIFT_NOT_FOUND', 'Work shift not found.')
      );
    }

    if (!shift.is_active) {
      throw new ConflictException(
        buildErrorResponse('WORK_SHIFT_INACTIVE', 'Work shift is inactive.')
      );
    }
  }

  private async ensureNoApprovedLeaveConflict(
    tx: Prisma.TransactionClient,
    values: EffectiveDriverAssignmentValues
  ): Promise<void> {
    const startDate = this.toDateOnlyStart(values.start_datetime);
    const endDate = this.toDateOnlyStart(new Date(values.end_datetime.getTime() - 1));

    const conflict = await tx.leave_requests.findFirst({
      where: {
        driver_id: values.driver_id,
        status: 'approved',
        is_deleted: false,
        start_date: { lte: endDate },
        end_date: { gte: startDate },
      },
      select: { id: true },
    });

    if (conflict) {
      throw new ConflictException(
        buildErrorResponse(
          'DRIVER_ASSIGNMENT_LEAVE_CONFLICT',
          'Driver has approved leave during this assignment.'
        )
      );
    }
  }

  private async ensureNoAssignmentOverlap(
    tx: Prisma.TransactionClient,
    values: EffectiveDriverAssignmentValues,
    excludeId: number | null
  ): Promise<void> {
    const rows = await tx.$queryRaw<{ id: number }[]>`
      SELECT TOP 1 [id]
      FROM [core].[driver_assignments] WITH (UPDLOCK, HOLDLOCK)
      WHERE [driver_id] = ${values.driver_id}
        AND [is_deleted] = 0
        AND [status] <> N'cancelled'
        AND (${excludeId} IS NULL OR [id] <> ${excludeId})
        AND ${values.start_datetime} < [end_datetime]
        AND ${values.end_datetime} > [start_datetime]
    `;

    if (rows.length > 0) {
      throw new ConflictException(
        buildErrorResponse('DRIVER_ASSIGNMENT_OVERLAP', 'Driver assignment overlaps another assignment.')
      );
    }
  }

  private async lockDriverAssignmentOrThrow(
    tx: Prisma.TransactionClient,
    id: number
  ): Promise<LockedAssignmentRow> {
    this.validateId(id);

    const rows = await tx.$queryRaw<LockedAssignmentRow[]>`
      SELECT TOP 1
        [id],
        [driver_id],
        [shift_id],
        [start_datetime],
        [end_datetime],
        [assignment_type],
        [status],
        [location],
        [task_description],
        [notes]
      FROM [core].[driver_assignments] WITH (UPDLOCK, HOLDLOCK)
      WHERE [id] = ${id}
        AND [is_deleted] = 0
    `;

    if (rows.length === 0) {
      this.throwDriverAssignmentNotFound();
    }

    return rows[0];
  }

  private async findDriverAssignmentOrThrow(id: number): Promise<DriverAssignmentRecord> {
    this.validateId(id);

    const assignment = await this.prisma.driver_assignments.findFirst({
      where: { id, is_deleted: false },
      include: this.getDriverAssignmentInclude(),
    });

    if (!assignment) {
      this.throwDriverAssignmentNotFound();
    }

    return assignment;
  }

  private validateId(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'id', message: 'id must be a positive integer' },
        ])
      );
    }
  }

  private parseDateTime(value: string, field: string): Date {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} must be a valid ISO datetime` },
        ])
      );
    }
    return date;
  }

  private normalizeAssignmentType(value: string): string {
    const normalized = this.normalizeRequiredString(value, 'assignment_type');
    if (!ASSIGNMENT_TYPES.includes(normalized as (typeof ASSIGNMENT_TYPES)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'assignment_type', message: 'assignment_type is invalid' },
        ])
      );
    }
    return normalized;
  }

  private normalizeCreateStatus(value: string): string {
    const normalized = this.normalizeRequiredString(value, 'status');
    if (normalized !== 'scheduled') {
      throw new UnprocessableEntityException(
        buildErrorResponse('DRIVER_ASSIGNMENT_STATUS_INVALID', 'Invalid assignment status.')
      );
    }
    return normalized;
  }

  private normalizeUpdateStatus(value: string): string {
    const normalized = this.normalizeRequiredString(value, 'status');
    if (!ASSIGNMENT_STATUSES.includes(normalized as (typeof ASSIGNMENT_STATUSES)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('DRIVER_ASSIGNMENT_STATUS_INVALID', 'Invalid assignment status.')
      );
    }
    return normalized;
  }

  private normalizeRequiredString(value: string | null | undefined, field: string): string {
    if (value === null || value === undefined) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} cannot be null` },
        ])
      );
    }

    const normalized = value.trim();
    if (!normalized) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} is required` },
        ])
      );
    }

    return normalized;
  }

  private normalizeNullableString(value: string | null | undefined): string | null {
    if (value === null || value === undefined) {
      return null;
    }

    const normalized = value.trim();
    return normalized || null;
  }

  private toDateOnlyStart(value: Date): Date {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }

  private getSkip(query: DriverAssignmentQueryDto): number {
    return query.skip ?? 0;
  }

  private getLimit(query: DriverAssignmentQueryDto): number {
    return query.limit ?? 20;
  }

  private getDriverAssignmentInclude() {
    return {
      drivers: {
        select: {
          id: true,
          driver_code: true,
          full_name: true,
        },
      },
      work_shifts: {
        select: {
          id: true,
          shift_code: true,
          shift_name: true,
        },
      },
    } satisfies Prisma.driver_assignmentsInclude;
  }

  private toDriverAssignmentResponse(
    assignment: DriverAssignmentRecord
  ): DriverAssignmentResponseDto {
    return {
      id: assignment.id,
      driver: {
        id: assignment.drivers.id,
        driver_code: assignment.drivers.driver_code,
        full_name: assignment.drivers.full_name,
      },
      shift: {
        id: assignment.work_shifts.id,
        shift_code: assignment.work_shifts.shift_code,
        shift_name: assignment.work_shifts.shift_name,
      },
      start_datetime: assignment.start_datetime,
      end_datetime: assignment.end_datetime,
      assignment_type: assignment.assignment_type,
      status: assignment.status,
      location: assignment.location,
      task_description: assignment.task_description,
      notes: assignment.notes,
      created_at: assignment.created_at,
      updated_at: assignment.updated_at,
    };
  }

  private throwDriverAssignmentNotFound(): never {
    throw new NotFoundException(
      buildErrorResponse('DRIVER_ASSIGNMENT_NOT_FOUND', 'Driver assignment not found.')
    );
  }

  private throwDriverAssignmentStatusInvalid(): never {
    throw new ConflictException(
      buildErrorResponse('DRIVER_ASSIGNMENT_STATUS_INVALID', 'Invalid assignment status transition.')
    );
  }

  private throwDriverAssignmentNotDeletable(): never {
    throw new ConflictException(
      buildErrorResponse(
        'DRIVER_ASSIGNMENT_NOT_DELETABLE',
        'Only scheduled or cancelled assignments can be deleted.'
      )
    );
  }

  private handleListError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('GET_DRIVER_ASSIGNMENTS_FAILED', 'Failed to load driver assignments.')
    );
  }

  private handleGetError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('GET_DRIVER_ASSIGNMENT_FAILED', 'Failed to load driver assignment.')
    );
  }

  private handleCreateError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('CREATE_DRIVER_ASSIGNMENT_FAILED', 'Failed to create driver assignment.')
    );
  }

  private handleUpdateError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('UPDATE_DRIVER_ASSIGNMENT_FAILED', 'Failed to update driver assignment.')
    );
  }

  private handleDeleteError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('DELETE_DRIVER_ASSIGNMENT_FAILED', 'Failed to delete driver assignment.')
    );
  }
}
