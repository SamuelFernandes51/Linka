import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, ValidateIf } from 'class-validator';

export class ListarIdeiasDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString({ message: 'tag deve ser um texto único' })
  @IsNotEmpty({ message: 'tag não pode ser vazia' })
  tag?: string;
}
