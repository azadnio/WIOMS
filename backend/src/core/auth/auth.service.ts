import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { AppConstants } from '../../common/constants/app.constants';
import { UsersService } from '../../features/users/users.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { SessionTokenDto } from './dto/session-token.dto';

type TokenType = 'access' | 'refresh' | 'session';

interface AuthTokenPayload {
  sub: number;
  email: string;
  role: string;
  tokenType: TokenType;
  sessionId: string;
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  sessionToken: string;
}

export interface AuthUserSummary {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface LoginResponse extends AuthTokensResponse {
  user: AuthUserSummary;
}

export interface SessionTokenResponse {
  session: {
    sessionId: string;
    userId: number;
    email: string;
    role: string;
  };
  user: AuthUserSummary;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(loginDto: LoginDto): Promise<LoginResponse> {
    console.log(`Login attempt for email: ${loginDto.email}`);
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isValidPassword = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );
    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.generateTokens({
      sub: user.id,
      email: user.email,
      role: user.role,
      sessionId: randomUUID(),
    });

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  async refreshToken(
    refreshTokenDto: RefreshTokenDto,
  ): Promise<AuthTokensResponse> {
    const payload = await this.verifyToken(
      refreshTokenDto.refreshToken,
      'refresh',
    );

    return this.generateTokens({
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      sessionId: payload.sessionId,
    });
  }

  async sessionToken(
    sessionTokenDto: SessionTokenDto,
  ): Promise<SessionTokenResponse> {
    const payload = await this.verifyToken(
      sessionTokenDto.sessionToken,
      'session',
    );
    const user = await this.usersService.findOne(payload.sub);

    return {
      session: {
        sessionId: payload.sessionId,
        userId: payload.sub,
        email: payload.email,
        role: payload.role,
      },
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }

  private getAccessSecret() {
    return this.configService.get<string>('JWT_SECRET', 'change-me');
  }

  private getRefreshSecret() {
    return this.configService.get<string>(
      'JWT_REFRESH_SECRET',
      this.getAccessSecret(),
    );
  }

  private getSessionSecret() {
    return this.configService.get<string>(
      'JWT_SESSION_SECRET',
      this.getAccessSecret(),
    );
  }

  private async generateTokens(
    basePayload: Omit<AuthTokenPayload, 'tokenType'>,
  ): Promise<AuthTokensResponse> {
    const [accessToken, refreshToken, sessionToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...basePayload, tokenType: 'access' },
        {
          secret: this.getAccessSecret(),
          expiresIn: AppConstants.JWT_ACCESS_EXPIRES_IN,
        },
      ),
      this.jwtService.signAsync(
        { ...basePayload, tokenType: 'refresh' },
        {
          secret: this.getRefreshSecret(),
          expiresIn: AppConstants.JWT_REFRESH_EXPIRES_IN,
        },
      ),
      this.jwtService.signAsync(
        { ...basePayload, tokenType: 'session' },
        {
          secret: this.getSessionSecret(),
          expiresIn: AppConstants.JWT_SESSION_EXPIRES_IN,
        },
      ),
    ]);

    return {
      accessToken,
      refreshToken,
      sessionToken,
    };
  }

  private async verifyToken(
    token: string,
    expectedType: TokenType,
  ): Promise<AuthTokenPayload> {
    let payload: AuthTokenPayload;

    try {
      const secret =
        expectedType === 'refresh'
          ? this.getRefreshSecret()
          : expectedType === 'session'
            ? this.getSessionSecret()
            : this.getAccessSecret();

      payload = await this.jwtService.verifyAsync<AuthTokenPayload>(token, {
        secret,
      });
    } catch {
      throw new UnauthorizedException('Invalid token');
    }

    if (payload.tokenType !== expectedType) {
      throw new UnauthorizedException('Invalid token type');
    }

    const user = await this.usersService.findOne(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Invalid token user');
    }

    return {
      ...payload,
      email: user.email,
      role: user.role,
    };
  }
}
