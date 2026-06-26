import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { CreateDriverLicenseDto } from './dto/create-driver-license.dto';
import { UpdateDriverLicenseDto } from './dto/update-driver-license.dto';
import { DriverLicenseResponseDto } from './dto/driver-license-response.dto';

type DriverLicenseRecord = {
  id: number;
  driver_id: number;
  license_number: string;
  license_class: string;
  issue_date: Date;
  expiry_date: Date;
  issuing_authority: string | null;
  status: string;
  created_at: Date | null;
  updated_at: Date | null;
};

@Injectable()
export class DriverLicensesService {
  constructor(private prisma: PrismaService) {}

  async listLicenses(driverId: number): Promise<DriverLicenseResponseDto[]> {
    await this.ensureDriverExists(driverId);

    const licenses = await this.prisma.driver_licenses.findMany({
      where: { driver_id: driverId, is_deleted: false },
      orderBy: { id: 'asc' },
    });

    return licenses.map((license) => this.toLicenseResponse(license));
  }

  async getLicense(driverId: number, licenseId: number): Promise<DriverLicenseResponseDto> {
    await this.ensureDriverExists(driverId);
    const license = await this.findLicenseOrThrow(driverId, licenseId);
    return this.toLicenseResponse(license);
  }

  async createLicense(
    driverId: number,
    data: CreateDriverLicenseDto,
    createdBy: number
  ): Promise<DriverLicenseResponseDto> {
    await this.ensureDriverExists(driverId);
    this.validateDateRange(data.issue_date, data.expiry_date);
    await this.checkDuplicateLicenseNumber(null, data.license_number);

    const license = await this.prisma.driver_licenses.create({
      data: {
        driver_id: driverId,
        license_number: data.license_number,
        license_class: data.license_class,
        issue_date: new Date(data.issue_date),
        expiry_date: new Date(data.expiry_date),
        issuing_authority: data.issuing_authority ?? null,
        status: data.status ?? 'valid',
        created_by: createdBy,
      },
    });

    return this.toLicenseResponse(license);
  }

  async updateLicense(
    driverId: number,
    licenseId: number,
    data: UpdateDriverLicenseDto,
    updatedBy: number
  ): Promise<DriverLicenseResponseDto> {
    await this.ensureDriverExists(driverId);
    const existing = await this.findLicenseOrThrow(driverId, licenseId);

    if (data.issue_date || data.expiry_date) {
      this.validateDateRange(
        data.issue_date ?? this.toDateOnly(existing.issue_date),
        data.expiry_date ?? this.toDateOnly(existing.expiry_date)
      );
    }

    if (data.license_number) {
      await this.checkDuplicateLicenseNumber(licenseId, data.license_number);
    }

    const updated = await this.prisma.driver_licenses.update({
      where: { id: licenseId },
      data: {
        license_number: data.license_number ?? undefined,
        license_class: data.license_class ?? undefined,
        issue_date: data.issue_date ? new Date(data.issue_date) : undefined,
        expiry_date: data.expiry_date ? new Date(data.expiry_date) : undefined,
        issuing_authority: data.issuing_authority === undefined ? undefined : data.issuing_authority,
        status: data.status ?? undefined,
        updated_at: new Date(),
        updated_by: updatedBy,
      },
    });

    return this.toLicenseResponse(updated);
  }

  async softDeleteLicense(driverId: number, licenseId: number, deletedBy: number): Promise<void> {
    await this.ensureDriverExists(driverId);
    await this.findLicenseOrThrow(driverId, licenseId);

    await this.prisma.driver_licenses.update({
      where: { id: licenseId },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        updated_by: deletedBy,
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

  private async findLicenseOrThrow(driverId: number, licenseId: number): Promise<DriverLicenseRecord> {
    const license = await this.prisma.driver_licenses.findFirst({
      where: {
        id: licenseId,
        driver_id: driverId,
        is_deleted: false,
      },
    });

    if (!license) {
      throw new NotFoundException(
        buildErrorResponse('LICENSE_NOT_FOUND', 'Không tìm thấy bằng lái')
      );
    }

    return license;
  }

  private async checkDuplicateLicenseNumber(licenseId: number | null, licenseNumber?: string): Promise<void> {
    if (!licenseNumber) {
      return;
    }

    const existing = await this.prisma.driver_licenses.findFirst({
      where: {
        license_number: licenseNumber,
        ...(licenseId ? { id: { not: licenseId } } : {}),
      },
    });

    if (existing) {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_LICENSE', 'Số bằng lái đã tồn tại')
      );
    }
  }

  private validateDateRange(issueDate: string, expiryDate: string): void {
    const issue = new Date(issueDate);
    const expiry = new Date(expiryDate);

    if (expiry <= issue) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Dữ liệu không hợp lệ', [
          { field: 'expiry_date', message: 'expiry_date phải lớn hơn issue_date' },
        ])
      );
    }
  }

  private toLicenseResponse(license: DriverLicenseRecord): DriverLicenseResponseDto {
    return {
      id: license.id,
      driver_id: license.driver_id,
      license_number: license.license_number,
      license_class: license.license_class,
      issue_date: this.toDateOnly(license.issue_date),
      expiry_date: this.toDateOnly(license.expiry_date),
      issuing_authority: license.issuing_authority,
      status: license.status,
      created_at: license.created_at,
      updated_at: license.updated_at,
    };
  }

  private toDateOnly(value: Date): string {
    return value.toISOString().slice(0, 10);
  }
}
