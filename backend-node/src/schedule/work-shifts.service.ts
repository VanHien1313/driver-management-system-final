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
import { CreateWorkShiftDto } from './dto/create-work-shift.dto';
import { UpdateWorkShiftDto } from './dto/update-work-shift.dto';
import { WorkShiftQueryDto } from './dto/work-shift-query.dto';
import { WorkShiftResponseDto } from './dto/work-shift-response.dto';

type WorkShiftRecord = {
  id: number;
  shift_code: string;
  shift_name: string;
  default_start_time: Date;
  default_end_time: Date;
  description: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date | null;
};

type WorkShiftListResponse = {
  meta: {
    skip: number;
    limit: number;
    total: number;
  };
  rows: WorkShiftResponseDto[];
};

type EffectiveWorkShiftValues = {
  shift_code: string;
  shift_name: string;
  default_start_time: Date;
  default_end_time: Date;
  description: string | null;
  is_active: boolean;
};

@Injectable()
export class WorkShiftsService {
  constructor(private readonly prisma: PrismaService) {}

  async listWorkShifts(query: WorkShiftQueryDto): Promise<WorkShiftListResponse> {
    const where: Prisma.work_shiftsWhereInput = { is_deleted: false };

    if (query.is_active !== undefined) {
      where.is_active = query.is_active;
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { shift_code: { contains: search } },
        { shift_name: { contains: search } },
      ];
    }

    try {
      const [total, rows] = await Promise.all([
        this.prisma.work_shifts.count({ where }),
        this.prisma.work_shifts.findMany({
          where,
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          skip: this.getSkip(query),
          take: this.getLimit(query),
          select: this.getWorkShiftSelect(),
        }),
      ]);

      return {
        meta: {
          skip: this.getSkip(query),
          limit: this.getLimit(query),
          total,
        },
        rows: rows.map((row) => this.toWorkShiftResponse(row)),
      };
    } catch (error) {
      this.handleListError(error);
    }
  }

  async getWorkShift(id: number): Promise<WorkShiftResponseDto> {
    try {
      const workShift = await this.findWorkShiftOrThrow(id);
      return this.toWorkShiftResponse(workShift);
    } catch (error) {
      this.handleGetError(error);
    }
  }

  async createWorkShift(data: CreateWorkShiftDto): Promise<WorkShiftResponseDto> {
    const effective = this.getEffectiveValuesForCreate(data);
    await this.checkDuplicateShiftCode(effective.shift_code);

    try {
      const created = await this.prisma.work_shifts.create({
        data: effective,
        select: this.getWorkShiftSelect(),
      });

      return this.toWorkShiftResponse(created);
    } catch (error) {
      this.handleCreateError(error);
    }
  }

  async updateWorkShift(
    id: number,
    data: UpdateWorkShiftDto
  ): Promise<WorkShiftResponseDto> {
    this.ensureUpdateHasEditableField(data);
    const existing = await this.findWorkShiftOrThrow(id);
    const effective = this.getEffectiveValuesForUpdate(existing, data);

    if (data.shift_code !== undefined && data.shift_code !== null) {
      await this.checkDuplicateShiftCode(effective.shift_code, id);
    }

    try {
      const updated = await this.prisma.work_shifts.update({
        where: { id },
        data: {
          shift_code: data.shift_code === undefined ? undefined : effective.shift_code,
          shift_name: data.shift_name === undefined ? undefined : effective.shift_name,
          default_start_time:
            data.default_start_time === undefined ? undefined : effective.default_start_time,
          default_end_time:
            data.default_end_time === undefined ? undefined : effective.default_end_time,
          description: data.description === undefined ? undefined : effective.description,
          is_active: data.is_active === undefined ? undefined : effective.is_active,
          updated_at: new Date(),
        },
        select: this.getWorkShiftSelect(),
      });

      return this.toWorkShiftResponse(updated);
    } catch (error) {
      this.handleUpdateError(error);
    }
  }

  async softDeleteWorkShift(id: number): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const existing = await tx.work_shifts.findFirst({
          where: { id, is_deleted: false },
          select: { id: true },
        });

        if (!existing) {
          this.throwWorkShiftNotFound();
        }

        const inUse = await tx.driver_assignments.findFirst({
          where: {
            shift_id: id,
            is_deleted: false,
            status: { not: 'cancelled' },
          },
          select: { id: true },
        });

        if (inUse) {
          throw new ConflictException(
            buildErrorResponse('WORK_SHIFT_IN_USE', 'Work shift is used by active assignments.')
          );
        }

        await tx.work_shifts.update({
          where: { id },
          data: {
            is_deleted: true,
            deleted_at: new Date(),
            updated_at: new Date(),
          },
        });
      });
    } catch (error) {
      this.handleDeleteError(error);
    }
  }

  private getEffectiveValuesForCreate(data: CreateWorkShiftDto): EffectiveWorkShiftValues {
    return {
      shift_code: this.normalizeRequiredString(data.shift_code, 'shift_code'),
      shift_name: this.normalizeRequiredString(data.shift_name, 'shift_name'),
      default_start_time: this.parseTimeOnly(data.default_start_time, 'default_start_time'),
      default_end_time: this.parseTimeOnly(data.default_end_time, 'default_end_time'),
      description: this.normalizeNullableString(data.description),
      is_active: data.is_active ?? true,
    };
  }

  private getEffectiveValuesForUpdate(
    existing: WorkShiftRecord,
    data: UpdateWorkShiftDto
  ): EffectiveWorkShiftValues {
    return {
      shift_code:
        data.shift_code === undefined || data.shift_code === null
          ? existing.shift_code
          : this.normalizeRequiredString(data.shift_code, 'shift_code'),
      shift_name:
        data.shift_name === undefined || data.shift_name === null
          ? existing.shift_name
          : this.normalizeRequiredString(data.shift_name, 'shift_name'),
      default_start_time:
        data.default_start_time === undefined || data.default_start_time === null
          ? existing.default_start_time
          : this.parseTimeOnly(data.default_start_time, 'default_start_time'),
      default_end_time:
        data.default_end_time === undefined || data.default_end_time === null
          ? existing.default_end_time
          : this.parseTimeOnly(data.default_end_time, 'default_end_time'),
      description:
        data.description === undefined ? existing.description : this.normalizeNullableString(data.description),
      is_active: data.is_active ?? existing.is_active,
    };
  }

  private ensureUpdateHasEditableField(data: UpdateWorkShiftDto): void {
    const hasEditableField =
      data.shift_code !== undefined ||
      data.shift_name !== undefined ||
      data.default_start_time !== undefined ||
      data.default_end_time !== undefined ||
      data.description !== undefined ||
      data.is_active !== undefined;

    if (!hasEditableField) {
      throw new BadRequestException(
        buildErrorResponse('WORK_SHIFT_UPDATE_EMPTY', 'At least one editable field is required.')
      );
    }
  }

  private async findWorkShiftOrThrow(id: number): Promise<WorkShiftRecord> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'id', message: 'id must be a positive integer' },
        ])
      );
    }

    const workShift = await this.prisma.work_shifts.findFirst({
      where: { id, is_deleted: false },
      select: this.getWorkShiftSelect(),
    });

    if (!workShift) {
      this.throwWorkShiftNotFound();
    }

    return workShift;
  }

  private async checkDuplicateShiftCode(shiftCode: string, excludeId?: number): Promise<void> {
    const existing = await this.prisma.work_shifts.findFirst({
      where: {
        shift_code: shiftCode,
        is_deleted: false,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (existing) {
      this.throwWorkShiftCodeExists();
    }
  }

  private parseTimeOnly(value: string, field: string): Date {
    const normalized = value?.trim();
    if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(normalized)) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} must use HH:mm or HH:mm:ss format` },
        ])
      );
    }

    const [hours, minutes, seconds = '00'] = normalized.split(':');
    return new Date(Date.UTC(1970, 0, 1, Number(hours), Number(minutes), Number(seconds)));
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

  private getSkip(query: WorkShiftQueryDto): number {
    return query.skip ?? 0;
  }

  private getLimit(query: WorkShiftQueryDto): number {
    return query.limit ?? 20;
  }

  private getWorkShiftSelect() {
    return {
      id: true,
      shift_code: true,
      shift_name: true,
      default_start_time: true,
      default_end_time: true,
      description: true,
      is_active: true,
      created_at: true,
      updated_at: true,
    } satisfies Prisma.work_shiftsSelect;
  }

  private toWorkShiftResponse(workShift: WorkShiftRecord): WorkShiftResponseDto {
    return {
      id: workShift.id,
      shift_code: workShift.shift_code,
      shift_name: workShift.shift_name,
      default_start_time: this.toTimeOnly(workShift.default_start_time),
      default_end_time: this.toTimeOnly(workShift.default_end_time),
      description: workShift.description,
      is_active: workShift.is_active,
      created_at: workShift.created_at,
      updated_at: workShift.updated_at,
    };
  }

  private toTimeOnly(value: Date): string {
    const hours = value.getUTCHours().toString().padStart(2, '0');
    const minutes = value.getUTCMinutes().toString().padStart(2, '0');
    const seconds = value.getUTCSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }

  private throwWorkShiftNotFound(): never {
    throw new NotFoundException(
      buildErrorResponse('WORK_SHIFT_NOT_FOUND', 'Work shift not found.')
    );
  }

  private throwWorkShiftCodeExists(): never {
    throw new ConflictException(
      buildErrorResponse('WORK_SHIFT_CODE_EXISTS', 'Work shift code already exists.')
    );
  }

  private handleListError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('GET_WORK_SHIFTS_FAILED', 'Failed to load work shifts.')
    );
  }

  private handleGetError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('GET_WORK_SHIFT_FAILED', 'Failed to load work shift.')
    );
  }

  private handleCreateError(error: unknown): never {
    this.handleUniqueCodeError(error);

    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('CREATE_WORK_SHIFT_FAILED', 'Failed to create work shift.')
    );
  }

  private handleUpdateError(error: unknown): never {
    this.handleUniqueCodeError(error);

    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('UPDATE_WORK_SHIFT_FAILED', 'Failed to update work shift.')
    );
  }

  private handleDeleteError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse('DELETE_WORK_SHIFT_FAILED', 'Failed to delete work shift.')
    );
  }

  private handleUniqueCodeError(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      this.throwWorkShiftCodeExists();
    }
  }
}
