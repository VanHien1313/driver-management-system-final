import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { CreateDriverHealthRecordDto } from './dto/create-driver-health-record.dto';
import { UpdateDriverHealthRecordDto } from './dto/update-driver-health-record.dto';
import { DriverHealthRecordResponseDto } from './dto/driver-health-record-response.dto';

type DriverHealthRecord = {
  id: number;
  driver_id: number;
  health_cert_code: string;
  hospital_name: string;
  doctor_name: string | null;
  issue_date: Date;
  expiry_date: Date;
  result: string;
  note: string | null;
  created_at: Date | null;
  updated_at: Date | null;
};

@Injectable()
export class DriverHealthRecordsService {
  constructor(private prisma: PrismaService) {}

  async listHealthRecords(driverId: number): Promise<DriverHealthRecordResponseDto[]> {
    await this.ensureDriverExists(driverId);

    const records = await this.prisma.driver_health_records.findMany({
      where: { driver_id: driverId, is_deleted: false },
      orderBy: { id: 'asc' },
    });

    return records.map((record) => this.toHealthRecordResponse(record));
  }

  async getHealthRecord(driverId: number, recordId: number): Promise<DriverHealthRecordResponseDto> {
    await this.ensureDriverExists(driverId);
    const record = await this.findHealthRecordOrThrow(driverId, recordId);
    return this.toHealthRecordResponse(record);
  }

  async createHealthRecord(
    driverId: number,
    data: CreateDriverHealthRecordDto,
    createdBy: number
  ): Promise<DriverHealthRecordResponseDto> {
    await this.ensureDriverExists(driverId);
    this.validateDateRange(data.issue_date, data.expiry_date);
    await this.checkDuplicateHealthCert(null, data.health_cert_code);

    const record = await this.prisma.driver_health_records.create({
      data: {
        driver_id: driverId,
        health_cert_code: data.health_cert_code,
        hospital_name: data.hospital_name,
        doctor_name: data.doctor_name ?? null,
        issue_date: new Date(data.issue_date),
        expiry_date: new Date(data.expiry_date),
        result: data.result ?? 'pass',
        note: data.note ?? null,
        created_by: createdBy,
      },
    });

    return this.toHealthRecordResponse(record);
  }

  async updateHealthRecord(
    driverId: number,
    recordId: number,
    data: UpdateDriverHealthRecordDto,
    _updatedBy: number
  ): Promise<DriverHealthRecordResponseDto> {
    await this.ensureDriverExists(driverId);
    const existing = await this.findHealthRecordOrThrow(driverId, recordId);

    if (data.issue_date || data.expiry_date) {
      this.validateDateRange(
        data.issue_date ?? this.toDateOnly(existing.issue_date),
        data.expiry_date ?? this.toDateOnly(existing.expiry_date)
      );
    }

    if (data.health_cert_code) {
      await this.checkDuplicateHealthCert(recordId, data.health_cert_code);
    }

    const updated = await this.prisma.driver_health_records.update({
      where: { id: recordId },
      data: {
        health_cert_code: data.health_cert_code ?? undefined,
        hospital_name: data.hospital_name ?? undefined,
        doctor_name: data.doctor_name === undefined ? undefined : data.doctor_name,
        issue_date: data.issue_date ? new Date(data.issue_date) : undefined,
        expiry_date: data.expiry_date ? new Date(data.expiry_date) : undefined,
        result: data.result ?? undefined,
        note: data.note === undefined ? undefined : data.note,
        updated_at: new Date(),
      },
    });

    return this.toHealthRecordResponse(updated);
  }

  async softDeleteHealthRecord(driverId: number, recordId: number, _deletedBy: number): Promise<void> {
    await this.ensureDriverExists(driverId);
    await this.findHealthRecordOrThrow(driverId, recordId);

    await this.prisma.driver_health_records.update({
      where: { id: recordId },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
      },
    });
  }

  private async ensureDriverExists(driverId: number): Promise<void> {
    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'Không tìm thấy tài xế')
      );
    }
  }

  private async findHealthRecordOrThrow(driverId: number, recordId: number): Promise<DriverHealthRecord> {
    const record = await this.prisma.driver_health_records.findFirst({
      where: {
        id: recordId,
        driver_id: driverId,
        is_deleted: false,
      },
    });

    if (!record) {
      throw new NotFoundException(
        buildErrorResponse('HEALTH_RECORD_NOT_FOUND', 'Không tìm thấy hồ sơ sức khỏe')
      );
    }

    return record;
  }

  private async checkDuplicateHealthCert(recordId: number | null, healthCertCode?: string): Promise<void> {
    if (!healthCertCode) {
      return;
    }

    const existing = await this.prisma.driver_health_records.findFirst({
      where: {
        health_cert_code: healthCertCode,
        ...(recordId ? { id: { not: recordId } } : {}),
      },
    });

    if (existing) {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_HEALTH_CERT', 'Mã giấy khám đã tồn tại')
      );
    }
  }

  private validateDateRange(issueDate: string, expiryDate: string): void {
    const issue = new Date(issueDate);
    const expiry = new Date(expiryDate);

    if (expiry <= issue) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Dữ liệu không hợp lệ')
      );
    }
  }

  private toHealthRecordResponse(record: DriverHealthRecord): DriverHealthRecordResponseDto {
    return {
      id: record.id,
      driver_id: record.driver_id,
      health_cert_code: record.health_cert_code,
      hospital_name: record.hospital_name,
      doctor_name: record.doctor_name,
      issue_date: this.toDateOnly(record.issue_date),
      expiry_date: this.toDateOnly(record.expiry_date),
      result: record.result,
      note: record.note,
      created_at: record.created_at,
      updated_at: record.updated_at,
    };
  }

  private toDateOnly(value: Date): string {
    return value.toISOString().slice(0, 10);
  }
}
