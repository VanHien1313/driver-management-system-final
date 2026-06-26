import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { LeaveRequestQueryDto } from './dto/leave-request-query.dto';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { UpdateLeaveRequestDto } from './dto/update-leave-request.dto';
import { ApproveLeaveRequestDto } from './dto/approve-leave-request.dto';
import { RejectLeaveRequestDto } from './dto/reject-leave-request.dto';
import { LeaveRequestResponseDto } from './dto/leave-request-response.dto';

const LEAVE_TYPES = ['annual', 'sick', 'personal', 'maternity', 'unpaid'] as const;
const LEAVE_STATUSES = ['pending', 'cancelled'] as const;

type LeaveRequestRecord = {
  id: number;
  driver_id: number;
  leave_type: string;
  start_date: Date;
  end_date: Date;
  leave_days: number | null;
  reason: string | null;
  status: string;
  approved_by: number | null;
  approved_at: Date | null;
  rejected_reason: string | null;
  created_at: Date | null;
  updated_at: Date | null;
};

type EffectiveLeaveRequestValues = {
  driver_id: number;
  leave_type: string;
  start_date: Date;
  end_date: Date;
  reason: string | null;
  status: string;
};

@Injectable()
export class LeaveRequestsService {
  constructor(private prisma: PrismaService, private notificationsService: NotificationsService) {}

  async listLeaveRequests(query: LeaveRequestQueryDto): Promise<LeaveRequestResponseDto[]> {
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
      where.start_date = {
        ...(typeof where.start_date === 'object' && where.start_date !== null ? where.start_date : {}),
        gte: this.parseDateOnly(query.from_date, 'from_date'),
      };
    }

    if (query.to_date) {
      where.end_date = {
        ...(typeof where.end_date === 'object' && where.end_date !== null ? where.end_date : {}),
        lte: this.parseDateOnly(query.to_date, 'to_date'),
      };
    }

    if (query.from_date && query.to_date) {
      this.validateDateRange(
        this.parseDateOnly(query.from_date, 'from_date'),
        this.parseDateOnly(query.to_date, 'to_date')
      );
    }

    const leaveRequests = await this.prisma.leave_requests.findMany({
      where,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
    });

    return leaveRequests.map((leaveRequest) => this.toLeaveRequestResponse(leaveRequest));
  }

  async getLeaveRequest(id: number): Promise<LeaveRequestResponseDto> {
    const leaveRequest = await this.findLeaveRequestOrThrow(id);
    return this.toLeaveRequestResponse(leaveRequest);
  }

  async createLeaveRequest(data: CreateLeaveRequestDto, _userId: number): Promise<LeaveRequestResponseDto> {
    await this.ensureDriverExists(data.driver_id);
    const effective = this.getEffectiveValuesForCreate(data);
    this.validateLeaveRequestValues(effective);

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
          ${effective.driver_id},
          ${effective.leave_type},
          ${effective.start_date},
          ${effective.end_date},
          ${effective.reason},
          ${effective.status}
        )
      `;

      return tx.leave_requests.findFirst({
        where: {
          driver_id: effective.driver_id,
          leave_type: effective.leave_type,
          start_date: effective.start_date,
          end_date: effective.end_date,
          reason: effective.reason,
          status: effective.status,
          is_deleted: false,
        },
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      });
    });

    if (!created) {
      throw new InternalServerErrorException(
        buildErrorResponse('INTERNAL_SERVER_ERROR', 'Failed to create leave request')
      );
    }

    return this.toLeaveRequestResponse(created);
  }

  async updateLeaveRequest(id: number, data: UpdateLeaveRequestDto, _userId: number): Promise<LeaveRequestResponseDto> {
    const existing = await this.findLeaveRequestOrThrow(id);
    this.ensureEditable(existing);

    const effective = this.getEffectiveValuesForUpdate(existing, data);

    if (data.driver_id !== undefined) {
      await this.ensureDriverExists(effective.driver_id);
    }

    this.validateLeaveRequestValues(effective);

    const updated = await this.prisma.leave_requests.update({
      where: { id },
      data: {
        driver_id: data.driver_id === undefined ? undefined : effective.driver_id,
        leave_type: data.leave_type === undefined ? undefined : effective.leave_type,
        start_date: data.start_date === undefined ? undefined : effective.start_date,
        end_date: data.end_date === undefined ? undefined : effective.end_date,
        reason: data.reason === undefined ? undefined : effective.reason,
        status: data.status === undefined ? undefined : effective.status,
        updated_at: new Date(),
      },
    });

    return this.toLeaveRequestResponse(updated);
  }

  async softDeleteLeaveRequest(id: number, _userId: number): Promise<void> {
    const existing = await this.findLeaveRequestOrThrow(id);
    this.ensureDeletable(existing);

    await this.prisma.leave_requests.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        updated_at: new Date(),
      },
    });
  }

  async approveLeaveRequest(
    id: number,
    data: ApproveLeaveRequestDto,
    userId: number
  ): Promise<LeaveRequestResponseDto> {
    const leaveRequest = await this.findLeaveRequestOrThrow(id);
    this.ensurePendingForWorkflow(leaveRequest);

    const note = this.normalizeNullableString(data.note);

    try {
      await this.executeApproveLeaveProcedure(id, userId, 'approve', note);
      const driver = await this.prisma.drivers.findFirst({ where: { id: leaveRequest.driver_id }, select: { user_id: true } });
      if (driver?.user_id) {
        await this.notificationsService.create({
          recipientId: driver.user_id,
          type: 'LEAVE_APPROVED',
          title: 'Leave Request Approved',
          message: 'Đơn nghỉ phép của bạn đã được phê duyệt.',
          reference: { type: 'leave_request', id: leaveRequest.id }
        });
      }
    } catch (error) {
      this.handleLeaveProcedureError(error, 'approve');
    }

    const updated = await this.findLeaveRequestOrThrow(id);
    return this.toLeaveRequestResponse(updated);
  }

  async rejectLeaveRequest(
    id: number,
    data: RejectLeaveRequestDto,
    userId: number
  ): Promise<LeaveRequestResponseDto> {
    const leaveRequest = await this.findLeaveRequestOrThrow(id);
    this.ensurePendingForWorkflow(leaveRequest);

    const reason = this.normalizeRequiredString(data.reason, 'reason');

    try {
      await this.executeApproveLeaveProcedure(id, userId, 'reject', reason);
      const driver = await this.prisma.drivers.findFirst({ where: { id: leaveRequest.driver_id }, select: { user_id: true } });
      if (driver?.user_id) {
        await this.notificationsService.create({
          recipientId: driver.user_id,
          type: 'LEAVE_REJECTED',
          title: 'Leave Request Rejected',
          message: 'Đơn nghỉ phép của bạn đã bị từ chối.',
          reference: { type: 'leave_request', id: leaveRequest.id }
        });
      }
    } catch (error) {
      this.handleLeaveProcedureError(error, 'reject');
    }

    const updated = await this.findLeaveRequestOrThrow(id);
    return this.toLeaveRequestResponse(updated);
  }

  private async findLeaveRequestOrThrow(id: number): Promise<LeaveRequestRecord> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'id', message: 'id must be a positive integer' },
        ])
      );
    }

    const leaveRequest = await this.prisma.leave_requests.findFirst({
      where: { id, is_deleted: false },
    });

    if (!leaveRequest) {
      throw new NotFoundException(
        buildErrorResponse('LEAVE_REQUEST_NOT_FOUND', 'Leave request not found')
      );
    }

    return leaveRequest;
  }

  private async ensureDriverExists(driverId: number): Promise<void> {
    if (!Number.isInteger(driverId) || driverId <= 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'driver_id', message: 'driver_id must be a positive integer' },
        ])
      );
    }

    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'Driver not found')
      );
    }
  }

  private getEffectiveValuesForCreate(data: CreateLeaveRequestDto): EffectiveLeaveRequestValues {
    return {
      driver_id: data.driver_id,
      leave_type: this.normalizeRequiredString(data.leave_type, 'leave_type'),
      start_date: this.parseDateOnly(data.start_date, 'start_date'),
      end_date: this.parseDateOnly(data.end_date, 'end_date'),
      reason: this.normalizeNullableString(data.reason),
      status: data.status ? this.normalizeRequiredString(data.status, 'status') : 'pending',
    };
  }

  private getEffectiveValuesForUpdate(
    existing: LeaveRequestRecord,
    data: UpdateLeaveRequestDto
  ): EffectiveLeaveRequestValues {
    return {
      driver_id: data.driver_id === undefined
        ? existing.driver_id
        : this.normalizeRequiredNumber(data.driver_id, 'driver_id'),
      leave_type: data.leave_type === undefined
        ? existing.leave_type
        : this.normalizeRequiredString(data.leave_type, 'leave_type'),
      start_date:
        data.start_date === undefined
          ? existing.start_date
          : this.parseRequiredDateOnly(data.start_date, 'start_date'),
      end_date:
        data.end_date === undefined
          ? existing.end_date
          : this.parseRequiredDateOnly(data.end_date, 'end_date'),
      reason: data.reason === undefined ? existing.reason : this.normalizeNullableString(data.reason),
      status: data.status === undefined
        ? existing.status
        : this.normalizeRequiredString(data.status, 'status'),
    };
  }

  private validateLeaveRequestValues(values: EffectiveLeaveRequestValues): void {
    this.validateLeaveType(values.leave_type);
    this.validateStatus(values.status);
    this.validateDateRange(values.start_date, values.end_date);
  }

  private validateDateRange(startDate: Date, endDate: Date): void {
    if (endDate < startDate) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_LEAVE_DATE_RANGE', 'Invalid leave date range', [
          { field: 'end_date', message: 'end_date must be greater than or equal to start_date' },
        ])
      );
    }
  }

  private validateLeaveType(leaveType: string): void {
    if (!LEAVE_TYPES.includes(leaveType as (typeof LEAVE_TYPES)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_LEAVE_TYPE', 'Invalid leave type', [
          { field: 'leave_type', message: 'leave_type must be annual, sick, personal, maternity, or unpaid' },
        ])
      );
    }
  }

  private validateStatus(status: string): void {
    if (!LEAVE_STATUSES.includes(status as (typeof LEAVE_STATUSES)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_LEAVE_STATUS', 'Invalid leave status', [
          { field: 'status', message: 'status must be pending or cancelled' },
        ])
      );
    }
  }

  private ensureEditable(leaveRequest: LeaveRequestRecord): void {
    if (leaveRequest.status !== 'pending') {
      throw new ConflictException(
        buildErrorResponse('INVALID_LEAVE_OPERATION', 'Only pending leave requests can be updated')
      );
    }
  }

  private ensureDeletable(leaveRequest: LeaveRequestRecord): void {
    if (leaveRequest.status !== 'pending') {
      throw new ConflictException(
        buildErrorResponse('INVALID_LEAVE_OPERATION', 'Only pending leave requests can be deleted')
      );
    }
  }

  private ensurePendingForWorkflow(leaveRequest: LeaveRequestRecord): void {
    if (leaveRequest.status !== 'pending') {
      throw new ConflictException(
        buildErrorResponse('INVALID_LEAVE_OPERATION', 'Only pending leave requests can be approved or rejected')
      );
    }
  }

  private async executeApproveLeaveProcedure(
    id: number,
    userId: number,
    action: 'approve' | 'reject',
    responseNote: string | null
  ): Promise<void> {
    await this.prisma.$executeRaw`
      EXEC training.usp_ApproveLeaveRequest
        ${id},
        ${userId},
        ${action},
        ${responseNote}
    `;
  }

  private handleLeaveProcedureError(error: unknown, action: 'approve' | 'reject'): never {
    const message = error instanceof Error ? error.message.toLowerCase() : '';

    if (
      action === 'approve' &&
      (message.includes('trung') ||
        message.includes('overlap') ||
        message.includes('duplicate') ||
        message.includes('date conflict') ||
        message.includes('khoang thoi gian'))
    ) {
      throw new ConflictException(
        buildErrorResponse('LEAVE_DATE_OVERLAP', 'Driver already has an approved leave request in this date range')
      );
    }

    const code = action === 'approve' ? 'LEAVE_APPROVAL_FAILED' : 'LEAVE_REJECTION_FAILED';
    const fallbackMessage = action === 'approve'
      ? 'Failed to approve leave request'
      : 'Failed to reject leave request';

    throw new InternalServerErrorException(
      buildErrorResponse(code, fallbackMessage)
    );
  }

  private parseRequiredDateOnly(value: string | null | undefined, field: string): Date {
    if (value === null || value === undefined) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} cannot be null` },
        ])
      );
    }

    return this.parseDateOnly(value, field);
  }

  private parseDateOnly(value: string, field: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_LEAVE_DATE_RANGE', 'Invalid leave date', [
          { field, message: `${field} must use YYYY-MM-DD format` },
        ])
      );
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_LEAVE_DATE_RANGE', 'Invalid leave date', [
          { field, message: `${field} is invalid` },
        ])
      );
    }

    return date;
  }

  private normalizeRequiredNumber(value: number | null | undefined, field: string): number {
    if (value === null || value === undefined) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} cannot be null` },
        ])
      );
    }

    return value;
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

  private toLeaveRequestResponse(leaveRequest: LeaveRequestRecord): LeaveRequestResponseDto {
    return {
      id: leaveRequest.id,
      driver_id: leaveRequest.driver_id,
      leave_type: leaveRequest.leave_type,
      start_date: this.toDateOnly(leaveRequest.start_date),
      end_date: this.toDateOnly(leaveRequest.end_date),
      leave_days: leaveRequest.leave_days,
      reason: leaveRequest.reason,
      status: leaveRequest.status,
      approved_by: leaveRequest.approved_by,
      approved_at: leaveRequest.approved_at,
      rejected_reason: leaveRequest.rejected_reason,
      created_at: leaveRequest.created_at,
      updated_at: leaveRequest.updated_at,
    };
  }

  private toDateOnly(value: Date): string {
    return value.toISOString().slice(0, 10);
  }
}
