import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { CriarIdeiaDto } from './dto/criar-ideia.dto';
import { ListarIdeiasDto } from './dto/listar-ideias.dto';
import { IdeiasService } from './ideias.service';
import { Ideia } from './schemas/ideia.schema';

@Controller('ideias')
export class IdeiasController {
  constructor(private readonly ideiasService: IdeiasService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  criar(@Body() dto: CriarIdeiaDto): Promise<Ideia> {
    return this.ideiasService.criar(dto);
  }

  @Get()
  listar(@Query() dto: ListarIdeiasDto): Promise<Ideia[]> {
    return this.ideiasService.listar(dto);
  }
}
