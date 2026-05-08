import { Body, Controller, Get, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { SessionTokenDto } from './dto/session-token.dto';
import {
  AuthTokensResponse,
  LoginResponse,
  SessionTokenResponse,
} from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() loginDto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(loginDto);
  }

  @Public()
  @Post('refresh-token')
  refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
  ): Promise<AuthTokensResponse> {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call
    return this.authService.refreshToken(refreshTokenDto);
  }

  @Public()
  @Post('session-token')
  sessionToken(
    @Body() sessionTokenDto: SessionTokenDto,
  ): Promise<SessionTokenResponse> {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call
    return this.authService.sessionToken(sessionTokenDto);
  }

  @Get('me')
  me(@CurrentUser() user: unknown) {
    return user;
  }
}
