import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { buildErrorResponse } from '../common/utils/error-response';
import { DriverResponseDto } from './dto/driver-response.dto';

@Injectable()
export class DriversService {
  constructor(private prisma: PrismaService) {}

  async listDrivers(query: {
    search?: string;
    status?: string;
    skip?: number;
    limit?: number;
  }): Promise<DriverResponseDto[]> {
    const where: Record<string, unknown> = { is_deleted: false };

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { driver_code: { contains: query.search } },
        { full_name: { contains: query.search } },
        { phone: { contains: query.search } },
      ];
    }

    const drivers = await this.prisma.drivers.findMany({
      where,
      orderBy: { id: 'asc' },
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
      include: {
        users_drivers_user_idTousers: {
          select: { id: true, username: true, email: true, status: true },
        },
      },
    });

    return drivers.map((driver) => this.toDriverResponse(driver));
  }

  async getDriverById(driverId: number): Promise<DriverResponseDto> {
    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
      include: {
        users_drivers_user_idTousers: {
          select: { id: true, username: true, email: true, status: true },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'Không tìm thấy tài xế')
      );
    }

    return this.toDriverResponse(driver);
  }

  async createDriver(data: CreateDriverDto, createdBy: number): Promise<DriverResponseDto> {
    await this.checkDuplicate(null, data.driver_code, data.citizen_id, data.phone);

    const driver = await this.prisma.drivers.create({
      data: {
        driver_code: data.driver_code,
        full_name: data.full_name,
        date_of_birth: new Date(data.date_of_birth),
        citizen_id: data.citizen_id,
        phone: data.phone,
        hire_date: new Date(data.hire_date),
        gender: data.gender ?? 'male',
        email: data.email ?? null,
        address: data.address ?? null,
        emergency_contact: data.emergency_contact ?? null,
        emergency_phone: data.emergency_phone ?? null,
        user_id: data.user_id ?? null,
        termination_date: data.termination_date ? new Date(data.termination_date) : null,
        status: data.status ?? 'active',
        created_by: createdBy,
      },
      include: {
        users_drivers_user_idTousers: {
          select: { id: true, username: true, email: true, status: true },
        },
      },
    });

    return this.toDriverResponse(driver);
  }

  async updateDriver(driverId: number, data: UpdateDriverDto, updatedBy: number): Promise<DriverResponseDto> {
    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'Không tìm thấy tài xế')
      );
    }

    if (data.driver_code || data.citizen_id || data.phone) {
      await this.checkDuplicate(driverId, data.driver_code, data.citizen_id, data.phone);
    }

    await this.ensureValidAge(data.date_of_birth, data.hire_date);

    const updated = await this.prisma.drivers.update({
      where: { id: driverId },
      data: {
        driver_code: data.driver_code ?? undefined,
        full_name: data.full_name ?? undefined,
        date_of_birth: data.date_of_birth ? new Date(data.date_of_birth) : undefined,
        citizen_id: data.citizen_id ?? undefined,
        phone: data.phone ?? undefined,
        hire_date: data.hire_date ? new Date(data.hire_date) : undefined,
        gender: data.gender ?? undefined,
        email: data.email ?? undefined,
        address: data.address ?? undefined,
        emergency_contact: data.emergency_contact ?? undefined,
        emergency_phone: data.emergency_phone ?? undefined,
        termination_date: data.termination_date ? new Date(data.termination_date) : undefined,
        status: data.status ?? undefined,
        updated_at: new Date(),
        updated_by: updatedBy,
      },
      include: {
        users_drivers_user_idTousers: {
          select: { id: true, username: true, email: true, status: true },
        },
      },
    });

    return this.toDriverResponse(updated);
  }

  async softDeleteDriver(driverId: number, deletedBy: number): Promise<void> {
    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'Không tìm thấy tài xế')
      );
    }

    await this.prisma.drivers.update({
      where: { id: driverId },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        deleted_by: deletedBy,
      },
    });
  }

  async linkUser(driverId: number, userId: number | null, updatedBy: number): Promise<DriverResponseDto> {
    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'Không tìm thấy tài xế')
      );
    }

    if (userId === null) {
      const updated = await this.prisma.drivers.update({
        where: { id: driverId },
        data: {
          user_id: null,
          updated_at: new Date(),
          updated_by: updatedBy,
        },
        include: {
          users_drivers_user_idTousers: {
            select: { id: true, username: true, email: true, status: true },
          },
        },
      });
      return this.toDriverResponse(updated);
    }

    const user = await this.prisma.users.findFirst({
      where: { id: userId, is_deleted: false, status: 'active' },
    });

    if (!user) {
      throw new NotFoundException(
        buildErrorResponse('USER_NOT_FOUND', 'Không tìm thấy tài khoản')
      );
    }

    const existingLink = await this.prisma.drivers.findFirst({
      where: {
        id: { not: driverId },
        user_id: userId,
        is_deleted: false,
      },
    });

    if (existingLink) {
      throw new ConflictException(
        buildErrorResponse('USER_ALREADY_LINKED', 'Tài khoản đã được liên kết với tài xế khác')
      );
    }

    const updated = await this.prisma.drivers.update({
      where: { id: driverId },
      data: {
        user_id: userId,
        updated_at: new Date(),
        updated_by: updatedBy,
      },
      include: {
        users_drivers_user_idTousers: {
          select: { id: true, username: true, email: true, status: true },
        },
      },
    });

    return this.toDriverResponse(updated);
  }

  private async checkDuplicate(
    driverId: number | null,
    driverCode?: string,
    citizenId?: string,
    phone?: string
  ) {
    if (driverCode) {
      const existing = await this.prisma.drivers.findFirst({
        where: { driver_code: driverCode, ...(driverId ? { id: { not: driverId } } : {}) },
      });
      if (existing) {
        throw new ConflictException(
          buildErrorResponse('DRIVER_CODE_EXISTS', 'Mã tài xế đã tồn tại')
        );
      }
    }

    if (citizenId) {
      const existing = await this.prisma.drivers.findFirst({
        where: { citizen_id: citizenId, ...(driverId ? { id: { not: driverId } } : {}) },
      });
      if (existing) {
        throw new ConflictException(
          buildErrorResponse('CITIZEN_ID_EXISTS', 'CCCD/CMND đã tồn tại')
        );
      }
    }

    if (phone) {
      const existing = await this.prisma.drivers.findFirst({
        where: { phone, ...(driverId ? { id: { not: driverId } } : {}) },
      });
      if (existing) {
        throw new ConflictException(
          buildErrorResponse('PHONE_EXISTS', 'Số điện thoại đã tồn tại')
        );
      }
    }
  }

  private async ensureValidAge(dateOfBirth?: string, hireDate?: string) {
    if (!dateOfBirth || !hireDate) {
      return;
    }

    const birth = new Date(dateOfBirth);
    const hire = new Date(hireDate);
    const age = hire.getFullYear() - birth.getFullYear();
    const adjustedAge =
      hire.getMonth() < birth.getMonth() ||
      (hire.getMonth() === birth.getMonth() && hire.getDate() < birth.getDate())
        ? age - 1
        : age;

    if (adjustedAge < 18) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Dữ liệu không hợp lệ', [
          { field: 'date_of_birth', message: 'Tài xế phải đủ 18 tuổi tại ngày vào làm' },
        ])
      );
    }
  }

  private toDriverResponse(driver: {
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
    hire_date: Date;
    termination_date: Date | null;
    status: string;
    user_id: number | null;
    created_at: Date | null;
    updated_at: Date | null;
    users_drivers_user_idTousers?: {
      id: number;
      username: string | null;
      email: string | null;
      status: string | null;
    } | null;
  }): DriverResponseDto {
    return {
      id: driver.id,
      driver_code: driver.driver_code,
      full_name: driver.full_name,
      date_of_birth: driver.date_of_birth,
      gender: driver.gender,
      citizen_id: driver.citizen_id,
      phone: driver.phone,
      email: driver.email,
      address: driver.address,
      emergency_contact: driver.emergency_contact,
      emergency_phone: driver.emergency_phone,
      hire_date: driver.hire_date,
      termination_date: driver.termination_date,
      status: driver.status,
      user_id: driver.user_id,
      created_at: driver.created_at,
      updated_at: driver.updated_at,
      user_info: driver.users_drivers_user_idTousers
        ? {
            id: driver.users_drivers_user_idTousers.id,
            username: driver.users_drivers_user_idTousers.username,
            email: driver.users_drivers_user_idTousers.email,
            status: driver.users_drivers_user_idTousers.status,
          }
        : null,
    };
  }
}
