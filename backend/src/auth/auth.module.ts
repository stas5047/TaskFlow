import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RefreshToken } from './entities/refresh-token.entity';
import { JwtStrategy } from './strategies/jwt.strategy';
import { TokenService } from './token.service';

const parseExpiresInSeconds = (value: string): number => {
  const directSeconds = Number(value);

  if (Number.isFinite(directSeconds)) {
    return directSeconds;
  }

  const match = /^(\d+)([smhd])$/.exec(value);

  if (!match) {
    throw new Error('JWT_ACCESS_EXPIRES_IN is invalid');
  }

  const amount = Number(match[1]);
  const unit = match[2];

  if (unit === 's') {
    return amount;
  }

  if (unit === 'm') {
    return amount * 60;
  }

  if (unit === 'h') {
    return amount * 60 * 60;
  }

  return amount * 24 * 60 * 60;
};

@Module({
  imports: [
    TypeOrmModule.forFeature([RefreshToken]),
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const accessSecret = config.get<string>('JWT_ACCESS_SECRET');
        const accessExpiresIn = config.get<string>('JWT_ACCESS_EXPIRES_IN');

        if (!accessSecret) {
          throw new Error('JWT_ACCESS_SECRET is not configured');
        }

        if (!accessExpiresIn) {
          throw new Error('JWT_ACCESS_EXPIRES_IN is not configured');
        }

        return {
          secret: accessSecret,
          signOptions: {
            expiresIn: parseExpiresInSeconds(accessExpiresIn),
          },
        };
      },
    }),
    UsersModule,
  ],
  providers: [AuthService, TokenService, JwtStrategy],
  controllers: [AuthController],
  exports: [JwtStrategy, PassportModule],
})
export class AuthModule {}
