import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { AttendanceQueryDto } from './dto/attendance-query.dto';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { UpsertAttendanceDto } from './dto/upsert-attendance.dto';
import { AttendanceResponseDto } from './dto/attendance-response.dto';

type AttendanceRecord = {
  id: bigint;
  driver_id: number;
  work_date: Date;
  status: string;
  check_in: Date | null;
  check_out: Date | null;
  total_hours: Prisma.Decimal;
  overtime_hours: Prisma.Decimal;
  trip_count: number;
  check_in_source: string;
  note: string | null;
  approved_by: number | null;
  created_at: Date | null;
  updated_at: Date | null;
};

type EffectiveAttendanceValues = {
  driver_id: number;
  work_date: Date;
  check_in: Date | null;
  check_out: Date | null;
  total_hours: number;
  overtime_hours: number;
  trip_count: number;
};

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  async listAttendance(query: AttendanceQueryDto): Promise<AttendanceResponseDto[]> {
    const where: Prisma.attendance_recordsWhereInput = { is_deleted: false };

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.from_date || query.to_date) {
      const workDate: Prisma.DateTimeFilter<'attendance_records'> = {};
      if (query.from_date) {
        workDate.gte = this.parseDateOnly(query.from_date, 'from_date');
      }
      if (query.to_date) {
        workDate.lte = this.parseDateOnly(query.to_date, 'to_date');
      }
      if (workDate.gte && workDate.lte && workDate.gte > workDate.lte) {
        throw new BadRequestException(
          buildErrorResponse('VALIDATION_ERROR', 'Dá»¯ liá»‡u khÃ´ng há»£p lá»‡', [
            { field: 'to_date', message: 'to_date pháº£i lá»›n hÆ¡n hoáº·c báº±ng from_date' },
          ])
        );
      }
      where.work_date = workDate;
    }

    const records = await this.prisma.attendance_records.findMany({
      where,
      orderBy: [{ work_date: 'desc' }, { id: 'desc' }],
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
    });

    return records.map((record) => this.toAttendanceResponse(record));
  }

  async getAttendanceById(id: string): Promise<AttendanceResponseDto> {
    const attendance = await this.findAttendanceOrThrow(this.parseAttendanceId(id));
    return this.toAttendanceResponse(attendance);
  }

  async createAttendance(data: CreateAttendanceDto, createdBy: number): Promise<AttendanceResponseDto> {
    await this.ensureDriverExists(data.driver_id);
    await this.ensureApprovedUserExists(data.approved_by);
    await this.checkDuplicateAttendance(null, data.driver_id, this.parseDateOnly(data.work_date, 'work_date'));

    const effective = this.getEffectiveValuesForCreate(data);
    this.validateAttendanceValues(effective);

    try {
      const attendance = await this.prisma.attendance_records.create({
        data: this.buildCreateData(data, createdBy),
      });

      return this.toAttendanceResponse(attendance);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async updateAttendance(id: string, data: UpdateAttendanceDto, _updatedBy: number): Promise<AttendanceResponseDto> {
    const attendanceId = this.parseAttendanceId(id);
    const existing = await this.findAttendanceOrThrow(attendanceId);
    const effective = this.getEffectiveValuesForUpdate(existing, data);

    if (data.driver_id !== undefined) {
      await this.ensureDriverExists(data.driver_id);
    }

    if (data.approved_by !== undefined) {
      await this.ensureApprovedUserExists(data.approved_by);
    }

    if (data.driver_id !== undefined || data.work_date !== undefined) {
      await this.checkDuplicateAttendance(attendanceId, effective.driver_id, effective.work_date);
    }

    this.validateAttendanceValues(effective);

    try {
      const updated = await this.prisma.attendance_records.update({
        where: { id: attendanceId },
        data: this.buildUpdateData(data),
      });

      return this.toAttendanceResponse(updated);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async softDeleteAttendance(id: string): Promise<void> {
    const attendanceId = this.parseAttendanceId(id);
    await this.findAttendanceOrThrow(attendanceId);

    await this.prisma.attendance_records.update({
      where: { id: attendanceId },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
      },
    });
  }

  async upsertAttendance(data: UpsertAttendanceDto, createdBy: number): Promise<AttendanceResponseDto> {
    await this.ensureDriverExists(data.driver_id);
    await this.ensureApprovedUserExists(data.approved_by);

    const workDate = this.parseDateOnly(data.work_date, 'work_date');
    const existing = await this.prisma.attendance_records.findUnique({
      where: {
        driver_id_work_date: {
          driver_id: data.driver_id,
          work_date: workDate,
        },
      },
    });

    const effective = existing
      ? this.getEffectiveValuesForUpdate(existing, data)
      : this.getEffectiveValuesForCreate(data);
    this.validateAttendanceValues(effective);

    try {
      const attendance = await this.prisma.attendance_records.upsert({
        where: {
          driver_id_work_date: {
            driver_id: data.driver_id,
            work_date: workDate,
          },
        },
        create: this.buildCreateData(data, createdBy),
        update: {
          ...this.buildUpdateData(data),
          is_deleted: false,
          deleted_at: null,
        },
      });

      return this.toAttendanceResponse(attendance);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  private async ensureDriverExists(driverId: number): Promise<void> {
    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'KhÃ´ng tÃ¬m tháº¥y tÃ i xáº¿')
      );
    }
  }

  private async ensureApprovedUserExists(userId?: number | null): Promise<void> {
    if (userId === undefined || userId === null) {
      return;
    }

    const user = await this.prisma.users.findFirst({
      where: { id: userId, is_deleted: false },
    });

    if (!user) {
      throw new NotFoundException(
        buildErrorResponse('USER_NOT_FOUND', 'KhÃ´ng tÃ¬m tháº¥y tÃ i khoáº£n')
      );
    }
  }

  private async findAttendanceOrThrow(id: bigint): Promise<AttendanceRecord> {
    const attendance = await this.prisma.attendance_records.findFirst({
      where: { id, is_deleted: false },
    });

    if (!attendance) {
      throw new NotFoundException(
        buildErrorResponse('ATTENDANCE_NOT_FOUND', 'KhÃ´ng tÃ¬m tháº¥y báº£n ghi cháº¥m cÃ´ng')
      );
    }

    return attendance;
  }

  private async checkDuplicateAttendance(
    attendanceId: bigint | null,
    driverId: number,
    workDate: Date
  ): Promise<void> {
    const existing = await this.prisma.attendance_records.findFirst({
      where: {
        driver_id: driverId,
        work_date: workDate,
        is_deleted: false,
        ...(attendanceId ? { id: { not: attendanceId } } : {}),
      },
    });

    if (existing) {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_ATTENDANCE', 'Báº£n ghi cháº¥m cÃ´ng Ä‘Ã£ tá»“n táº¡i')
      );
    }
  }

  private getEffectiveValuesForCreate(data: CreateAttendanceDto): EffectiveAttendanceValues {
    return {
      driver_id: data.driver_id,
      work_date: this.parseDateOnly(data.work_date, 'work_date'),
      check_in: this.parseOptionalTime(data.check_in, 'check_in'),
      check_out: this.parseOptionalTime(data.check_out, 'check_out'),
      total_hours: data.total_hours ?? 0,
      overtime_hours: data.overtime_hours ?? 0,
      trip_count: data.trip_count ?? 0,
    };
  }

  private getEffectiveValuesForUpdate(
    existing: AttendanceRecord,
    data: UpdateAttendanceDto
  ): EffectiveAttendanceValues {
    return {
      driver_id: data.driver_id ?? existing.driver_id,
      work_date: data.work_date ? this.parseDateOnly(data.work_date, 'work_date') : existing.work_date,
      check_in: data.check_in === undefined ? existing.check_in : this.parseOptionalTime(data.check_in, 'check_in'),
      check_out:
        data.check_out === undefined ? existing.check_out : this.parseOptionalTime(data.check_out, 'check_out'),
      total_hours: data.total_hours ?? existing.total_hours.toNumber(),
      overtime_hours: data.overtime_hours ?? existing.overtime_hours.toNumber(),
      trip_count: data.trip_count ?? existing.trip_count,
    };
  }

  private buildCreateData(data: CreateAttendanceDto, createdBy: number): Prisma.attendance_recordsUncheckedCreateInput {
    return {
      driver_id: data.driver_id,
      work_date: this.parseDateOnly(data.work_date, 'work_date'),
      status: data.status ?? 'present',
      check_in: this.parseOptionalTime(data.check_in, 'check_in'),
      check_out: this.parseOptionalTime(data.check_out, 'check_out'),
      total_hours: data.total_hours ?? 0,
      overtime_hours: data.overtime_hours ?? 0,
      trip_count: data.trip_count ?? 0,
      check_in_source: data.check_in_source ?? 'manual',
      note: data.note ?? null,
      approved_by: data.approved_by ?? null,
      created_by: createdBy,
    };
  }

  private buildUpdateData(data: UpdateAttendanceDto): Prisma.attendance_recordsUncheckedUpdateInput {
    return {
      driver_id: data.driver_id ?? undefined,
      work_date: data.work_date ? this.parseDateOnly(data.work_date, 'work_date') : undefined,
      status: data.status ?? undefined,
      check_in: data.check_in === undefined ? undefined : this.parseOptionalTime(data.check_in, 'check_in'),
      check_out: data.check_out === undefined ? undefined : this.parseOptionalTime(data.check_out, 'check_out'),
      total_hours: data.total_hours ?? undefined,
      overtime_hours: data.overtime_hours ?? undefined,
      trip_count: data.trip_count ?? undefined,
      check_in_source: data.check_in_source ?? undefined,
      note: data.note === undefined ? undefined : data.note,
      approved_by: data.approved_by === undefined ? undefined : data.approved_by,
      updated_at: new Date(),
    };
  }

  private validateAttendanceValues(values: EffectiveAttendanceValues): void {
    if (values.check_in && values.check_out && values.check_out <= values.check_in) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_TIME_RANGE', 'Giá» ra pháº£i sau giá» vÃ o', [
          { field: 'check_out', message: 'check_out pháº£i lá»›n hÆ¡n check_in' },
        ])
      );
    }

    if (!Number.isFinite(values.total_hours) || values.total_hours < 0 || values.total_hours > 24) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Dá»¯ liá»‡u khÃ´ng há»£p lá»‡', [
          { field: 'total_hours', message: 'total_hours pháº£i trong khoáº£ng 0..24' },
        ])
      );
    }

    if (!Number.isFinite(values.overtime_hours) || values.overtime_hours < 0 || values.overtime_hours > 12) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_OVERTIME', 'Giá» tÄƒng ca khÃ´ng há»£p lá»‡', [
          { field: 'overtime_hours', message: 'overtime_hours pháº£i trong khoáº£ng 0..12' },
        ])
      );
    }

    if (values.overtime_hours > values.total_hours) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_OVERTIME', 'Giá» tÄƒng ca khÃ´ng thá»ƒ vÆ°á»£t tá»•ng giá» lÃ m', [
          { field: 'overtime_hours', message: 'overtime_hours pháº£i nhá» hÆ¡n hoáº·c báº±ng total_hours' },
        ])
      );
    }

    if (!Number.isInteger(values.trip_count) || values.trip_count < 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Dá»¯ liá»‡u khÃ´ng há»£p lá»‡', [
          { field: 'trip_count', message: 'trip_count pháº£i lá»›n hÆ¡n hoáº·c báº±ng 0' },
        ])
      );
    }
  }

  private parseAttendanceId(value: string): bigint {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Dá»¯ liá»‡u khÃ´ng há»£p lá»‡', [
          { field: 'id', message: 'id pháº£i lÃ  sá»‘ nguyÃªn dÆ°Æ¡ng' },
        ])
      );
    }

    const id = BigInt(value);
    if (id <= 0n) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Dá»¯ liá»‡u khÃ´ng há»£p lá»‡', [
          { field: 'id', message: 'id pháº£i lÃ  sá»‘ nguyÃªn dÆ°Æ¡ng' },
        ])
      );
    }
    return id;
  }

  private parseDateOnly(value: string, field: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Dá»¯ liá»‡u khÃ´ng há»£p lá»‡', [
          { field, message: `${field} pháº£i cÃ³ Ä‘á»‹nh dáº¡ng YYYY-MM-DD` },
        ])
      );
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Dá»¯ liá»‡u khÃ´ng há»£p lá»‡', [
          { field, message: `${field} khÃ´ng há»£p lá»‡` },
        ])
      );
    }
    return date;
  }

  private parseOptionalTime(value: string | null | undefined, field: string): Date | null {
    if (value === undefined || value === null) {
      return null;
    }

    const normalized = value.length === 5 ? `${value}:00` : value;
    if (!/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(normalized)) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Dá»¯ liá»‡u khÃ´ng há»£p lá»‡', [
          { field, message: `${field} pháº£i cÃ³ Ä‘á»‹nh dáº¡ng HH:mm hoáº·c HH:mm:ss` },
        ])
      );
    }

    return new Date(`1970-01-01T${normalized}.000Z`);
  }

  private handlePrismaError(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_ATTENDANCE', 'Báº£n ghi cháº¥m cÃ´ng Ä‘Ã£ tá»“n táº¡i')
      );
    }
  }

  private toAttendanceResponse(record: AttendanceRecord): AttendanceResponseDto {
    return {
      id: record.id.toString(),
      driver_id: record.driver_id,
      work_date: this.toDateOnly(record.work_date),
      status: record.status,
      check_in: this.toTimeOnly(record.check_in),
      check_out: this.toTimeOnly(record.check_out),
      total_hours: record.total_hours.toNumber(),
      overtime_hours: record.overtime_hours.toNumber(),
      trip_count: record.trip_count,
      check_in_source: record.check_in_source,
      note: record.note,
      approved_by: record.approved_by,
      created_at: record.created_at,
      updated_at: record.updated_at,
    };
  }

  private toDateOnly(value: Date): string {
    return value.toISOString().slice(0, 10);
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
}
