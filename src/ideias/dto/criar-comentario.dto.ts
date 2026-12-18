import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CriarComentarioDto {
  @Transform(trim)
  @IsString({ message: 'autor deve ser um texto' })
  @IsNotEmpty({ message: 'autor é obrigatório' })
  autor: string;

  @Transform(trim)
  @IsString({ message: 'texto deve ser um texto' })
  @IsNotEmpty({ message: 'texto é obrigatório' })
  texto: string;
}
