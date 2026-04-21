import { ApiProperty } from '@nestjs/swagger';

class AuthUserDto {
  @ApiProperty({
    description: 'User id',
    example: '5d4b9f4f-13d5-4c5e-b0e3-61be93fc4c5e',
  })
  id: string;

  @ApiProperty({ description: 'User name', example: 'John Doe' })
  name: string;

  @ApiProperty({ description: 'User email', example: 'john@example.com' })
  email: string;
}

export class AuthResponseDto {
  @ApiProperty({
    description: 'Access token JWT',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken: string;

  @ApiProperty({
    description: 'Refresh token JWT',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  refreshToken: string;

  @ApiProperty({ description: 'Authenticated user profile', type: AuthUserDto })
  user: AuthUserDto;
}
