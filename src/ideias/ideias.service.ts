import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CriarIdeiaDto } from './dto/criar-ideia.dto';
import { ListarIdeiasDto } from './dto/listar-ideias.dto';
import { Ideia } from './schemas/ideia.schema';

@Injectable()
export class IdeiasService {
  constructor(
    @InjectModel(Ideia.name) private readonly ideiaModel: Model<Ideia>,
  ) {}

  async criar(dto: CriarIdeiaDto): Promise<Ideia> {
    const tags = [...new Set((dto.tags ?? []).map((tag) => tag.toLowerCase()))];

    return this.ideiaModel.create({
      titulo: dto.titulo,
      ...(dto.descricao !== undefined && { descricao: dto.descricao }),
      autor: dto.autor,
      tags,
    });
  }

  async listar(dto: ListarIdeiasDto): Promise<Ideia[]> {
    const filtro = dto.tag !== undefined ? { tags: dto.tag } : {};

    return this.ideiaModel.find(filtro).sort({ criadoEm: -1 }).exec();
  }
}
