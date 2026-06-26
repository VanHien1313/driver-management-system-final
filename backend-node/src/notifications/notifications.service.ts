import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateNotificationDto, tx?: Prisma.TransactionClient) {
    let content = data.message;
    if (data.reference) {
      try {
        content = JSON.stringify({ message: data.message, reference: data.reference });
      } catch (e) {
        content = data.message;
      }
    }

    const prismaClient = tx || this.prisma;
    return prismaClient.notifications.create({
      data: {
        user_id: data.recipientId,
        title: data.title,
        content: content,
        noti_type: data.type,
      }
    });
  }

  async list(userId: number, skip: number = 0, limit: number = 20, isRead?: boolean) {
    const where: any = { user_id: userId };
    if (isRead !== undefined) {
      where.is_read = isRead;
    }

    try {
      const [total, records] = await Promise.all([
        this.prisma.notifications.count({ where }),
        this.prisma.notifications.findMany({
          where,
          skip,
          take: limit,
          orderBy: { created_at: 'desc' }
        })
      ]);

      const data = records.map(r => {
        let parsedContent = r.content;
        try {
          if (r.content && (r.content.startsWith('{') || r.content.startsWith('['))) {
            parsedContent = JSON.parse(r.content);
          }
        } catch (e) {
          // ignore, keep as string
        }

        return {
          id: r.id.toString(), // BigInt to string
          user_id: r.user_id,
          title: r.title,
          content: parsedContent,
          noti_type: r.noti_type,
          priority: r.priority,
          channel: r.channel,
          is_read: r.is_read,
          read_at: r.read_at,
          expires_at: r.expires_at,
          created_at: r.created_at
        };
      });

      return {
        data,
        meta: { total, skip, limit }
      };
    } catch (err) {
      throw new BadRequestException('GET_NOTIFICATIONS_FAILED');
    }
  }

  async unreadCount(userId: number) {
    try {
      const count = await this.prisma.notifications.count({
        where: { user_id: userId, is_read: false }
      });
      return { unread_count: count };
    } catch (err) {
      throw new BadRequestException('GET_UNREAD_COUNT_FAILED');
    }
  }

  async markAsRead(userId: number, id: string) {
    let notiId: bigint;
    try {
      notiId = BigInt(id);
    } catch {
      throw new NotFoundException('NOTIFICATION_NOT_FOUND');
    }

    const noti = await this.prisma.notifications.findUnique({
      where: { id: notiId }
    });

    if (!noti || noti.user_id !== userId) {
      throw new NotFoundException('NOTIFICATION_NOT_FOUND');
    }

    if (noti.is_read) {
      return { success: true };
    }

    try {
      await this.prisma.notifications.update({
        where: { id: notiId },
        data: { is_read: true, read_at: new Date() }
      });
      return { success: true };
    } catch (err) {
      throw new BadRequestException('MARK_NOTIFICATION_READ_FAILED');
    }
  }

  async markAllAsRead(userId: number) {
    try {
      await this.prisma.notifications.updateMany({
        where: { user_id: userId, is_read: false },
        data: { is_read: true, read_at: new Date() }
      });
      return { success: true };
    } catch (err) {
      throw new BadRequestException('MARK_ALL_NOTIFICATIONS_READ_FAILED');
    }
  }
}
