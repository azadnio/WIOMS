import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { LogModule } from './log/log.module';

@Module({
  imports: [AuthModule, LogModule],
  exports: [AuthModule, LogModule],
})
export class CoreModule {}
