import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimTags = ({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? item.trim() : item))
    : value;

export class CriarIdeiaDto {
  @ApiProperty({
    description: 'Título da ideia',
    maxLength: 80,
    example: 'Melhorar o login',
  })
  @Transform(trim)
  @IsString({ message: 'titulo deve ser um texto' })
  @IsNotEmpty({ message: 'titulo é obrigatório' })
  @MaxLength(80, { message: 'titulo deve ter no máximo 80 caracteres' })
  titulo: string;

  @ApiPropertyOptional({
    description:
      'Descrição opcional da ideia; se enviada, não pode ser nula nem vazia',
    maxLength: 500,
    example: 'Adicionar login com Google',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trim)
  @IsString({ message: 'descricao deve ser um texto' })
  @IsNotEmpty({ message: 'descricao não pode ser vazia' })
  @MaxLength(500, {
    message: 'descricao deve ter no máximo 500 caracteres',
  })
  descricao?: string;

  @ApiProperty({
    description: 'Nome de quem publicou a ideia',
    example: 'Samuel',
  })
  @Transform(trim)
  @IsString({ message: 'autor deve ser um texto' })
  @IsNotEmpty({ message: 'autor é obrigatório' })
  autor: string;

  @ApiPropertyOptional({
    description:
      'Tags da ideia; são convertidas para minúsculas e duplicatas são removidas',
    type: [String],
    example: ['front', 'ux'],
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimTags)
  @IsArray({ message: 'tags deve ser uma lista de textos' })
  @IsString({ each: true, message: 'cada tag deve ser um texto' })
  @IsNotEmpty({ each: true, message: 'tag não pode ser vazia' })
  tags?: string[];
}
