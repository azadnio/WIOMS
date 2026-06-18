import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'], // Only log errors and warnings
  });

  const PORT = process.env.SERVER_PORT || 3000;
  await app.listen(PORT);
  console.log(`Server is running on port ${PORT}`);
}
void bootstrap();
