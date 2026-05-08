import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { AppConstants } from './common/constants/app.constants';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix(AppConstants.API_PREFIX);
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = process.env.PORT || AppConstants.DEFAULT_PORT;
  await app.listen(port);
  console.log(`Server is running on port ${port}`);

  // const preferredPort = Number(process.env.PORT ?? AppConstants.DEFAULT_PORT);
  // const maxAttempts = 10;

  // for (let i = 0; i < maxAttempts; i += 1) {
  //   const port = preferredPort + i;
  //   try {
  //     await app.listen(port);
  //     if (i > 0) {
  //       console.warn(
  //         `Port ${preferredPort} was busy. Server started on port ${port}.`,
  //       );
  //     }
  //     return;
  //   } catch (error) {
  //     const err = error as NodeJS.ErrnoException;
  //     if (err.code !== 'EADDRINUSE' || i === maxAttempts - 1) {
  //       throw error;
  //     }
  //   }
  // }
}
void bootstrap();
