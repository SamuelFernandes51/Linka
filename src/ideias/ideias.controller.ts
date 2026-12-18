import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { CriarComentarioDto } from './dto/criar-comentario.dto';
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

  @Patch(':id/curtir')
  curtir(@Param('id', ParseObjectIdPipe) id: Types.ObjectId): Promise<Ideia> {
    return this.ideiasService.curtir(id);
  }

  @Post(':id/comentarios')
  @HttpCode(HttpStatus.CREATED)
  comentar(
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: CriarComentarioDto,
  ): Promise<Ideia> {
    return this.ideiasService.comentar(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async excluir(
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    await this.ideiasService.excluir(id);
  }
}
