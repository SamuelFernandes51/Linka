import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, ValidateIf } from 'class-validator';

export class ListarIdeiasDto {
  @ApiPropertyOptional({
    description:
      'Tag exata para filtrar (convertida para minúsculas; não pode ser vazia nem repetida)',
    example: 'front',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'tag deve ser um texto único' })
  @IsNotEmpty({ message: 'tag não pode ser vazia' })
  tag?: string;
}
