import { IsJWT, IsString } from 'class-validator';

export class SessionTokenDto {
  @IsString()
  @IsJWT()
  sessionToken!: string;
}
