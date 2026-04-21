import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { RefreshToken } from './entities/refresh-token.entity';

type RefreshJwtPayload = {
  sub: string;
  jti: string;
};

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokensRepository: Repository<RefreshToken>,
  ) {}

  async generateTokenPair(
    userId: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const jti = randomUUID();
    const refreshSecret = this.getRefreshSecret();
    const refreshExpiresIn = this.getRefreshExpiresInSeconds();

    const accessToken = await this.jwtService.signAsync({ sub: userId });
    const refreshToken = await this.jwtService.signAsync(
      { sub: userId, jti },
      {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
      },
    );

    const tokenHash = await bcrypt.hash(refreshToken, 12);

    await this.refreshTokensRepository.insert({
      id: jti,
      userId,
      tokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return { accessToken, refreshToken };
  }

  async verifyRefreshToken(rawToken: string): Promise<RefreshToken> {
    let payload: RefreshJwtPayload;

    try {
      const decoded = await this.jwtService.verifyAsync<RefreshJwtPayload>(
        rawToken,
        {
          secret: this.getRefreshSecret(),
        },
      );

      if (!decoded?.jti || !decoded?.sub) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      payload = decoded;
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokenEntity = await this.refreshTokensRepository.findOne({
      where: { id: payload.jti },
    });

    if (!tokenEntity) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (tokenEntity.expiresAt.getTime() <= Date.now()) {
      await this.revokeRefreshToken(tokenEntity.id);
      throw new UnauthorizedException('Invalid refresh token');
    }

    const isTokenValid = await bcrypt.compare(rawToken, tokenEntity.tokenHash);

    if (!isTokenValid || tokenEntity.userId !== payload.sub) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return tokenEntity;
  }

  async revokeRefreshToken(jti: string): Promise<void> {
    await this.refreshTokensRepository.delete({ id: jti });
  }

  private getRefreshSecret(): string {
    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET');

    if (!refreshSecret) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return refreshSecret;
  }

  private getRefreshExpiresInSeconds(): number {
    const refreshExpiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
    );

    if (!refreshExpiresIn) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const directSeconds = Number(refreshExpiresIn);

    if (Number.isFinite(directSeconds)) {
      return directSeconds;
    }

    const match = /^(\d+)([smhd])$/.exec(refreshExpiresIn);

    if (!match) {
      throw new UnauthorizedException('Invalid refresh token');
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
  }
}
