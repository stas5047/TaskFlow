import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

type TokenPair = { accessToken: string; refreshToken: string };
type RefreshTokenEntity = { id: string; userId: string };

describe('AuthService', () => {
  let service: AuthService;
  let usersService: {
    findByEmail: jest.Mock;
    findById: jest.Mock;
    create: jest.Mock;
  };
  let tokenService: {
    generateTokenPair: jest.Mock;
    verifyRefreshToken: jest.Mock;
    revokeRefreshToken: jest.Mock;
  };
  let bcryptHashMock: jest.Mock;
  let bcryptCompareMock: jest.Mock;

  const baseUser: User = {
    id: 'user-1',
    name: 'User One',
    email: 'user1@example.com',
    passwordHash: 'stored_hash',
    createdAt: new Date('2026-04-23T00:00:00.000Z'),
    projects: [],
    projectMembers: [],
    tasks: [],
    refreshTokens: [],
  };

  beforeEach(async () => {
    usersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
    };
    tokenService = {
      generateTokenPair: jest.fn(),
      verifyRefreshToken: jest.fn(),
      revokeRefreshToken: jest.fn(),
    };

    bcryptHashMock = bcrypt.hash as jest.Mock;
    bcryptCompareMock = bcrypt.compare as jest.Mock;
    bcryptHashMock.mockReset();
    bcryptCompareMock.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('register success', async () => {
    const tokens: TokenPair = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    };
    usersService.findByEmail.mockResolvedValue(null);
    bcryptHashMock.mockResolvedValue('hashed_password');
    usersService.create.mockResolvedValue(baseUser);
    tokenService.generateTokenPair.mockResolvedValue(tokens);

    const result = await service.register({
      name: 'User One',
      email: 'user1@example.com',
      password: 'password123',
    });

    expect(usersService.create).toHaveBeenCalledWith({
      name: 'User One',
      email: 'user1@example.com',
      passwordHash: 'hashed_password',
    });
    expect(tokenService.generateTokenPair).toHaveBeenCalledWith(baseUser.id);
    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: {
        id: baseUser.id,
        name: baseUser.name,
        email: baseUser.email,
      },
    });
  });

  it('register email conflict', async () => {
    usersService.findByEmail.mockResolvedValue(baseUser);

    await expect(
      service.register({
        name: 'User One',
        email: 'user1@example.com',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('login success', async () => {
    const tokens: TokenPair = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    };
    usersService.findByEmail.mockResolvedValue(baseUser);
    bcryptCompareMock.mockResolvedValue(true);
    tokenService.generateTokenPair.mockResolvedValue(tokens);

    const result = await service.login({
      email: 'user1@example.com',
      password: 'password123',
    });

    expect(tokenService.generateTokenPair).toHaveBeenCalledWith(baseUser.id);
    expect(result.user.email).toBe(baseUser.email);
  });

  it('login wrong password', async () => {
    usersService.findByEmail.mockResolvedValue(baseUser);
    bcryptCompareMock.mockResolvedValue(false);

    await expect(
      service.login({ email: 'user1@example.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('login unknown email', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@example.com', password: 'password123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refresh success rotates token and returns new pair', async () => {
    const verifiedToken: RefreshTokenEntity = { id: 'jti-1', userId: 'user-1' };
    const tokens: TokenPair = {
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    };
    tokenService.verifyRefreshToken.mockResolvedValue(verifiedToken);
    tokenService.revokeRefreshToken.mockResolvedValue(undefined);
    usersService.findById.mockResolvedValue(baseUser);
    tokenService.generateTokenPair.mockResolvedValue(tokens);

    const result = await service.refresh({ refreshToken: 'raw-token' });

    expect(tokenService.verifyRefreshToken).toHaveBeenCalledWith('raw-token');
    expect(tokenService.revokeRefreshToken).toHaveBeenCalledWith('jti-1');
    expect(tokenService.generateTokenPair).toHaveBeenCalledWith('user-1');
    expect(result.accessToken).toBe('new-access-token');
  });

  it('logout success', async () => {
    tokenService.verifyRefreshToken.mockResolvedValue({
      id: 'jti-1',
      userId: 'user-1',
    });
    tokenService.revokeRefreshToken.mockResolvedValue(undefined);

    await service.logout({ refreshToken: 'raw-token' }, 'user-1');

    expect(tokenService.revokeRefreshToken).toHaveBeenCalledWith('jti-1');
  });

  it('logout wrong owner', async () => {
    tokenService.verifyRefreshToken.mockResolvedValue({
      id: 'jti-1',
      userId: 'other-user',
    });

    await expect(
      service.logout({ refreshToken: 'raw-token' }, 'user-1'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
