import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CriarComentarioDto {
  @ApiProperty({
    description: 'Nome de quem comentou',
    example: 'Ana',
  })
  @Transform(trim)
  @IsString({ message: 'autor deve ser um texto' })
  @IsNotEmpty({ message: 'autor é obrigatório' })
  autor: string;

  @ApiProperty({
    description: 'Texto do comentário',
    example: 'Gostei da ideia!',
  })
  @Transform(trim)
  @IsString({ message: 'texto deve ser um texto' })
  @IsNotEmpty({ message: 'texto é obrigatório' })
  texto: string;
}
