import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { CreateDriverContractDto } from './dto/create-driver-contract.dto';
import { UpdateDriverContractDto } from './dto/update-driver-contract.dto';
import { DriverContractResponseDto } from './dto/driver-contract-response.dto';

type DriverContract = {
  id: number;
  driver_id: number;
  contract_code: string;
  contract_type: string;
  start_date: Date;
  end_date: Date | null;
  probation_end_date: Date | null;
  base_salary: Prisma.Decimal;
  position: string | null;
  signed_at: Date | null;
  status: string;
  created_at: Date | null;
  updated_at: Date | null;
};

@Injectable()
export class DriverContractsService {
  constructor(private prisma: PrismaService) {}

  async listContracts(driverId: number): Promise<DriverContractResponseDto[]> {
    await this.ensureDriverExists(driverId);

    const contracts = await this.prisma.employment_contracts.findMany({
      where: { driver_id: driverId, is_deleted: false },
      orderBy: { id: 'asc' },
    });

    return contracts.map((contract) => this.toContractResponse(contract));
  }

  async getContract(driverId: number, contractId: number): Promise<DriverContractResponseDto> {
    await this.ensureDriverExists(driverId);
    const contract = await this.findContractOrThrow(driverId, contractId);
    return this.toContractResponse(contract);
  }

  async createContract(
    driverId: number,
    data: CreateDriverContractDto,
    createdBy: number
  ): Promise<DriverContractResponseDto> {
    await this.ensureDriverExists(driverId);
    this.validateSalary(data.base_salary);
    this.validateDateRange(data.start_date, data.end_date ?? null, data.probation_end_date ?? null);
    await this.checkDuplicateContract(null, data.contract_code);

    const contract = await this.prisma.employment_contracts.create({
      data: {
        driver_id: driverId,
        contract_code: data.contract_code,
        contract_type: data.contract_type ?? 'definite',
        start_date: new Date(data.start_date),
        end_date: data.end_date ? new Date(data.end_date) : null,
        probation_end_date: data.probation_end_date ? new Date(data.probation_end_date) : null,
        base_salary: data.base_salary,
        position: data.position ?? null,
        signed_at: data.signed_at ? new Date(data.signed_at) : null,
        status: data.status ?? 'active',
        created_by: createdBy,
      },
    });

    return this.toContractResponse(contract);
  }

  async updateContract(
    driverId: number,
    contractId: number,
    data: UpdateDriverContractDto,
    updatedBy: number
  ): Promise<DriverContractResponseDto> {
    await this.ensureDriverExists(driverId);
    const existing = await this.findContractOrThrow(driverId, contractId);

    if (data.base_salary !== undefined) {
      this.validateSalary(data.base_salary);
    }

    if (
      data.start_date !== undefined ||
      data.end_date !== undefined ||
      data.probation_end_date !== undefined
    ) {
      this.validateDateRange(
        data.start_date ?? this.toDateOnly(existing.start_date),
        data.end_date === undefined ? this.toOptionalDateOnly(existing.end_date) : data.end_date,
        data.probation_end_date === undefined
          ? this.toOptionalDateOnly(existing.probation_end_date)
          : data.probation_end_date
      );
    }

    if (data.contract_code) {
      await this.checkDuplicateContract(contractId, data.contract_code);
    }

    const updated = await this.prisma.employment_contracts.update({
      where: { id: contractId },
      data: {
        contract_code: data.contract_code ?? undefined,
        contract_type: data.contract_type ?? undefined,
        start_date: data.start_date ? new Date(data.start_date) : undefined,
        end_date: this.toNullableDateUpdate(data.end_date),
        probation_end_date: this.toNullableDateUpdate(data.probation_end_date),
        base_salary: data.base_salary ?? undefined,
        position: data.position === undefined ? undefined : data.position,
        signed_at: this.toNullableDateUpdate(data.signed_at),
        status: data.status ?? undefined,
        updated_at: new Date(),
        updated_by: updatedBy,
      },
    });

    return this.toContractResponse(updated);
  }

  async softDeleteContract(driverId: number, contractId: number, deletedBy: number): Promise<void> {
    await this.ensureDriverExists(driverId);
    await this.findContractOrThrow(driverId, contractId);

    await this.prisma.employment_contracts.update({
      where: { id: contractId },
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

  private async findContractOrThrow(driverId: number, contractId: number): Promise<DriverContract> {
    const contract = await this.prisma.employment_contracts.findFirst({
      where: {
        id: contractId,
        driver_id: driverId,
        is_deleted: false,
      },
    });

    if (!contract) {
      throw new NotFoundException(
        buildErrorResponse('CONTRACT_NOT_FOUND', 'Không tìm thấy hợp đồng')
      );
    }

    return contract;
  }

  private async checkDuplicateContract(contractId: number | null, contractCode?: string): Promise<void> {
    if (!contractCode) {
      return;
    }

    const existing = await this.prisma.employment_contracts.findFirst({
      where: {
        contract_code: contractCode,
        ...(contractId ? { id: { not: contractId } } : {}),
      },
    });

    if (existing) {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_CONTRACT', 'Mã hợp đồng đã tồn tại')
      );
    }
  }

  private validateSalary(baseSalary: number): void {
    if (!Number.isFinite(baseSalary) || baseSalary <= 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Dữ liệu không hợp lệ')
      );
    }
  }

  private validateDateRange(
    startDate: string,
    endDate?: string | null,
    probationEndDate?: string | null
  ): void {
    const start = new Date(startDate);

    if (endDate) {
      const end = new Date(endDate);
      if (end <= start) {
        throw new UnprocessableEntityException(
          buildErrorResponse('VALIDATION_ERROR', 'Dữ liệu không hợp lệ')
        );
      }
    }

    if (probationEndDate) {
      const probationEnd = new Date(probationEndDate);
      if (probationEnd < start) {
        throw new UnprocessableEntityException(
          buildErrorResponse('VALIDATION_ERROR', 'Dữ liệu không hợp lệ')
        );
      }
    }
  }

  private toContractResponse(contract: DriverContract): DriverContractResponseDto {
    return {
      id: contract.id,
      driver_id: contract.driver_id,
      contract_code: contract.contract_code,
      contract_type: contract.contract_type,
      start_date: this.toDateOnly(contract.start_date),
      end_date: this.toOptionalDateOnly(contract.end_date),
      probation_end_date: this.toOptionalDateOnly(contract.probation_end_date),
      base_salary: contract.base_salary.toNumber(),
      position: contract.position,
      signed_at: this.toOptionalDateOnly(contract.signed_at),
      status: contract.status,
      created_at: contract.created_at,
      updated_at: contract.updated_at,
    };
  }

  private toNullableDateUpdate(value: string | null | undefined): Date | null | undefined {
    if (value === undefined) {
      return undefined;
    }
    return value ? new Date(value) : null;
  }

  private toOptionalDateOnly(value: Date | null): string | null {
    return value ? this.toDateOnly(value) : null;
  }

  private toDateOnly(value: Date): string {
    return value.toISOString().slice(0, 10);
  }
}
