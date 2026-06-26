import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { buildErrorResponse } from '../common/utils/error-response';
import { REQUEST_TYPE_PROFILE_UPDATE } from '../me/constants';
import { ProfileUpdateRequestQueryDto } from './dto/profile-update-request-query.dto';

const PROFILE_UPDATE_ALLOWED_FIELDS = [
  'phone',
  'email',
  'address',
  'emergency_contact',
  'emergency_phone',
] as const;

@Injectable()
export class DriverProfileUpdateRequestsService {
  constructor(private readonly prisma: PrismaService, private readonly notificationsService: NotificationsService) {}

  async listProfileUpdateRequests(query: ProfileUpdateRequestQueryDto) {
    const where: Record<string, unknown> = {
      request_type: REQUEST_TYPE_PROFILE_UPDATE,
    };

    if (query.status) {
      where.status = query.status;
    }

    const skip = query.skip ?? 0;
    const limit = query.limit ?? 20;

    try {
      const [total, rows] = await Promise.all([
        this.prisma.approval_requests.count({ where }),
        this.prisma.approval_requests.findMany({
          where,
          orderBy: [{ requested_at: 'desc' }, { id: 'desc' }],
          skip,
          take: limit,
          select: {
            id: true,
            reference_id: true,
            requester_id: true,
            status: true,
            requested_at: true,
          },
        }),
      ]);

      const driverIds = [...new Set(rows.map((r) => r.reference_id))];
      const userIds = [...new Set(rows.map((r) => r.requester_id))];

      const [drivers, users] = await Promise.all([
        driverIds.length > 0
          ? this.prisma.drivers.findMany({
              where: { id: { in: driverIds } },
              select: { id: true, driver_code: true, full_name: true },
            })
          : [],
        userIds.length > 0
          ? this.prisma.users.findMany({
              where: { id: { in: userIds } },
              select: { id: true, username: true, full_name: true },
            })
          : [],
      ]);

      const driverMap = new Map(drivers.map((d): [number, typeof d] => [d.id, d]));
      const userMap = new Map(users.map((u): [number, typeof u] => [u.id, u]));

      return {
        meta: { skip, limit, total },
        rows: rows.map((row) => {
          const driver = driverMap.get(row.reference_id);
          const requester = userMap.get(row.requester_id);
          return {
            id: row.id,
            status: row.status,
            requested_at: row.requested_at,
            driver: driver
              ? { id: driver.id, driver_code: driver.driver_code, full_name: driver.full_name }
              : null,
            requester: requester
              ? { id: requester.id, username: requester.username, full_name: requester.full_name }
              : null,
          };
        }),
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        buildErrorResponse('PROFILE_UPDATE_LIST_FAILED', 'Failed to list profile update requests.')
      );
    }
  }

  async getProfileUpdateRequestDetail(id: number) {
    try {
      const request = await this.prisma.approval_requests.findFirst({
        where: { id, request_type: REQUEST_TYPE_PROFILE_UPDATE },
        select: {
          id: true,
          reference_id: true,
          requester_id: true,
          approver_id: true,
          status: true,
          request_note: true,
          response_note: true,
          requested_at: true,
          responded_at: true,
        },
      });

      if (!request) {
        throw new NotFoundException(
          buildErrorResponse('PROFILE_UPDATE_REQUEST_NOT_FOUND', 'Request not found.')
        );
      }

      const payload = this.safeParseJson(request.request_note);

      const driver = await this.prisma.drivers.findFirst({
        where: { id: request.reference_id },
        select: { id: true, driver_code: true, full_name: true, phone: true, email: true, address: true, emergency_contact: true, emergency_phone: true },
      });

      return {
        id: request.id,
        status: request.status,
        requested_at: request.requested_at,
        responded_at: request.responded_at,
        response_note: request.response_note,
        current_values: payload.current_values || null,
        requested_changes: payload.requested_changes || null,
        driver: driver
          ? { id: driver.id, driver_code: driver.driver_code, full_name: driver.full_name }
          : null,
        driver_current_db: driver
          ? { phone: driver.phone, email: driver.email, address: driver.address, emergency_contact: driver.emergency_contact, emergency_phone: driver.emergency_phone }
          : null,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        buildErrorResponse('PROFILE_UPDATE_DETAIL_FAILED', 'Failed to get request detail.')
      );
    }
  }

  async approveProfileUpdateRequest(id: number, approverId: number, responseNote?: string) {
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const request = await tx.approval_requests.findFirst({
          where: { id, request_type: REQUEST_TYPE_PROFILE_UPDATE },
        });

        if (!request) {
          throw new NotFoundException(
            buildErrorResponse('PROFILE_UPDATE_REQUEST_NOT_FOUND', 'Request not found.')
          );
        }

        if (request.status !== 'pending') {
          throw new BadRequestException(
            buildErrorResponse('PROFILE_UPDATE_NOT_PENDING', 'Request is no longer pending.')
          );
        }

        const payload = this.safeParseJson(request.request_note);
        const currentValues = payload.current_values;
        const requestedChanges = payload.requested_changes;

        if (!currentValues || !requestedChanges) {
          throw new InternalServerErrorException(
            buildErrorResponse('PROFILE_UPDATE_APPROVE_FAILED', 'Invalid request payload.')
          );
        }

        const driver = await tx.drivers.findFirst({
          where: { id: request.reference_id, is_deleted: false },
          select: { id: true, user_id: true, phone: true, email: true, address: true, emergency_contact: true, emergency_phone: true },
        });

        if (!driver) {
          throw new NotFoundException(
            buildErrorResponse('DRIVER_NOT_FOUND', 'Driver not found.')
          );
        }

        // Stale-data check: compare snapshot with current DB
        for (const field of PROFILE_UPDATE_ALLOWED_FIELDS) {
          if (field in currentValues) {
            const snapshotValue = currentValues[field] ?? null;
            const dbValue = driver[field] ?? null;
            if (snapshotValue !== dbValue) {
              throw new ConflictException(
                buildErrorResponse(
                  'PROFILE_UPDATE_STALE_DATA',
                  'Driver profile has changed since request was created.'
                )
              );
            }
          }
        }

        // Build update data from requested_changes only
        const updateData: Record<string, unknown> = {
          updated_at: new Date(),
        };
        for (const field of PROFILE_UPDATE_ALLOWED_FIELDS) {
          if (field in requestedChanges) {
            updateData[field] = requestedChanges[field];
          }
        }

        await tx.drivers.update({
          where: { id: driver.id },
          data: updateData,
        });

        await tx.approval_requests.update({
          where: { id },
          data: {
            status: 'approved',
            approver_id: approverId,
            responded_at: new Date(),
            response_note: responseNote || null,
          },
        });

        if (driver.user_id) {
          await this.notificationsService.create({
            recipientId: driver.user_id,
            type: 'PROFILE_UPDATE_APPROVED',
            title: 'Profile Update Approved',
            message: 'Yêu cầu cập nhật hồ sơ của bạn đã được phê duyệt.',
            reference: { type: 'profile_update_request', id: request.id }
          }, tx);
        }
        return { id: request.id, status: 'approved' };
      });

      return {
        id: result.id,
        status: result.status,
        message: 'Profile update request approved successfully.',
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        buildErrorResponse('PROFILE_UPDATE_APPROVE_FAILED', 'Failed to approve request.')
      );
    }
  }

  async rejectProfileUpdateRequest(id: number, approverId: number, reason: string) {
    try {
      const request = await this.prisma.approval_requests.findFirst({
        where: { id, request_type: REQUEST_TYPE_PROFILE_UPDATE },
      });

      if (!request) {
        throw new NotFoundException(
          buildErrorResponse('PROFILE_UPDATE_REQUEST_NOT_FOUND', 'Request not found.')
        );
      }

      if (request.status !== 'pending') {
        throw new BadRequestException(
          buildErrorResponse('PROFILE_UPDATE_NOT_PENDING', 'Request is no longer pending.')
        );
      }

      await this.prisma.approval_requests.update({
        where: { id },
        data: {
          status: 'rejected',
          approver_id: approverId,
          responded_at: new Date(),
          response_note: reason,
        },
      });

      const driver = await this.prisma.drivers.findFirst({ where: { id: request.reference_id }, select: { user_id: true } });
      if (driver?.user_id) {
        await this.notificationsService.create({
          recipientId: driver.user_id,
          type: 'PROFILE_UPDATE_REJECTED',
          title: 'Profile Update Rejected',
          message: 'Yêu cầu cập nhật hồ sơ của bạn đã bị từ chối.',
          reference: { type: 'profile_update_request', id: request.id }
        });
      }
      return {
        id: request.id,
        status: 'rejected',
        message: 'Profile update request rejected.',
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException(
        buildErrorResponse('PROFILE_UPDATE_REJECT_FAILED', 'Failed to reject request.')
      );
    }
  }

  private safeParseJson(value: string | null): Record<string, Record<string, string | null>> {
    if (!value) return {};
    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }
}
