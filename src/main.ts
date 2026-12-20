import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { createDemoAuth } from './demo-auth.js';

async function bootstrap() {
  const authenticate = createDemoAuth(
    process.env.ADMIN_USERNAME,
    process.env.ADMIN_PASSWORD,
  );
  const app = await NestFactory.create(AppModule);

  app.use(authenticate);
  app.enableShutdownHooks();

  const config = new DocumentBuilder()
    .setTitle('Home Hub API')
    .setVersion('1.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
