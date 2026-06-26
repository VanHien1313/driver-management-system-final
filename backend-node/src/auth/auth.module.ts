import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import type { Algorithm } from 'jsonwebtoken';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('SECRET_KEY');
        const algorithm = config.get<Algorithm>('ALGORITHM') ?? 'HS256';
        const expireMinutes =
          config.get<number>('ACCESS_TOKEN_EXPIRE_MINUTES') ?? 15;

        if (!secret) {
          throw new Error('Missing SECRET_KEY in environment variables');
        }

        return {
          secret,
          signOptions: {
            expiresIn: `${expireMinutes}m`,
            algorithm,
          },
        };
      },
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}