import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async listUsers(search?: string, skip?: number, limit?: number) {
    const linkedUsers = await this.prisma.drivers.findMany({
      where: { user_id: { not: null }, is_deleted: false },
      select: { user_id: true },
    });

    const linkedIds = linkedUsers
      .map((item) => item.user_id)
      .filter((id): id is number => typeof id === 'number');

    const where: Record<string, unknown> = {
      is_deleted: false,
      status: 'active',
    };

    if (linkedIds.length > 0) {
      where.id = { notIn: linkedIds };
    }

    if (search) {
      const term = search;
      where.OR = [
        { username: { contains: term } },
        { full_name: { contains: term } },
        { email: { contains: term } },
        { phone: { contains: term } },
      ];
    }

    return this.prisma.users.findMany({
      where,
      select: {
        id: true,
        username: true,
        email: true,
        role_id: true,
      },
      orderBy: { username: 'asc' },
      skip: typeof skip === 'number' ? skip : undefined,
      take: typeof limit === 'number' ? limit : undefined,
    });
  }
}
