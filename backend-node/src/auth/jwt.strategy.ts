import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';

function getRequiredJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('SECRET_KEY');
  if (!secret) {
    throw new Error('Missing SECRET_KEY in environment variables');
  }
  return secret;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private config: ConfigService, private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getRequiredJwtSecret(config),
    });
  }

  async validate(payload: { sub?: string }) {
    const userId = Number(payload?.sub);
    if (!userId) {
      return null;
    }

    const user = await this.prisma.users.findFirst({
      where: { id: userId, status: 'active', is_deleted: false },
    });

    return user || null;
  }
}
