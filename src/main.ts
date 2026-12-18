import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ValidationError } from 'class-validator';
import { AppModule } from './app.module';

function mensagensDeValidacao(errors: ValidationError[]): string[] {
  return errors.flatMap((error) => {
    const mensagens = error.constraints
      ? Object.entries(error.constraints).map(([chave, mensagem]) =>
          chave === 'whitelistValidation'
            ? `O campo "${error.property}" não é permitido.`
            : mensagem,
        )
      : [];

    return [...mensagens, ...mensagensDeValidacao(error.children ?? [])];
  });
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) =>
        new BadRequestException({
          statusCode: 400,
          message: mensagensDeValidacao(errors),
          error: 'Bad Request',
        }),
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
