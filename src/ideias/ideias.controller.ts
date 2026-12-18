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
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { CriarComentarioDto } from './dto/criar-comentario.dto';
import { CriarIdeiaDto } from './dto/criar-ideia.dto';
import { ListarIdeiasDto } from './dto/listar-ideias.dto';
import { IdeiasService } from './ideias.service';
import { Ideia } from './schemas/ideia.schema';

const ID_EXEMPLO = '6b2486837ae5d654ea322e44';
const ID_DESCRICAO = 'ObjectId da ideia (24 caracteres hexadecimais)';

@ApiTags('ideias')
@Controller('ideias')
export class IdeiasController {
  constructor(private readonly ideiasService: IdeiasService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Cria uma ideia' })
  @ApiResponse({ status: 201, description: 'Ideia criada' })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  criar(@Body() dto: CriarIdeiaDto): Promise<Ideia> {
    return this.ideiasService.criar(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista ideias, da mais nova para a mais antiga' })
  @ApiQuery({
    name: 'tag',
    required: false,
    type: String,
    description:
      'Tag exata para filtrar (sem diferenciar maiúsculas de minúsculas)',
    example: 'front',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de ideias, da mais nova para a mais antiga',
  })
  @ApiResponse({ status: 400, description: 'Parâmetro tag inválido' })
  listar(@Query() dto: ListarIdeiasDto): Promise<Ideia[]> {
    return this.ideiasService.listar(dto);
  }

  @Patch(':id/curtir')
  @ApiOperation({ summary: 'Curtir uma ideia' })
  @ApiParam({
    name: 'id',
    description: ID_DESCRICAO,
    example: ID_EXEMPLO,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Ideia atualizada com curtidas incrementadas',
  })
  @ApiResponse({
    status: 404,
    description: 'Ideia não encontrada ou identificador inválido',
  })
  curtir(@Param('id', ParseObjectIdPipe) id: Types.ObjectId): Promise<Ideia> {
    return this.ideiasService.curtir(id);
  }

  @Post(':id/comentarios')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Adiciona um comentário a uma ideia' })
  @ApiParam({
    name: 'id',
    description: ID_DESCRICAO,
    example: ID_EXEMPLO,
    type: String,
  })
  @ApiResponse({
    status: 201,
    description: 'Ideia atualizada com o novo comentário',
  })
  @ApiResponse({ status: 400, description: 'Dados inválidos' })
  @ApiResponse({
    status: 404,
    description: 'Ideia não encontrada ou identificador inválido',
  })
  comentar(
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: CriarComentarioDto,
  ): Promise<Ideia> {
    return this.ideiasService.comentar(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Exclui uma ideia e seus comentários' })
  @ApiParam({
    name: 'id',
    description: ID_DESCRICAO,
    example: ID_EXEMPLO,
    type: String,
  })
  @ApiResponse({ status: 204, description: 'Ideia excluída, sem corpo' })
  @ApiResponse({
    status: 404,
    description: 'Ideia não encontrada ou identificador inválido',
  })
  async excluir(
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    await this.ideiasService.excluir(id);
  }
}
