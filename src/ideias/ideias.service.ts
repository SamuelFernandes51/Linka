import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CriarComentarioDto } from './dto/criar-comentario.dto';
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

  async curtir(id: Types.ObjectId): Promise<Ideia> {
    const ideia = await this.ideiaModel
      .findOneAndUpdate({ _id: id }, { $inc: { curtidas: 1 } }, { new: true })
      .exec();

    if (!ideia) {
      throw new NotFoundException('Ideia não encontrada');
    }

    return ideia;
  }

  async comentar(id: Types.ObjectId, dto: CriarComentarioDto): Promise<Ideia> {
    const comentario = {
      autor: dto.autor,
      texto: dto.texto,
      criadoEm: new Date(),
    };

    const ideia = await this.ideiaModel
      .findOneAndUpdate(
        { _id: id },
        { $push: { comentarios: comentario } },
        { new: true },
      )
      .exec();

    if (!ideia) {
      throw new NotFoundException('Ideia não encontrada');
    }

    return ideia;
  }

  async excluir(id: Types.ObjectId): Promise<void> {
    const resultado = await this.ideiaModel.deleteOne({ _id: id }).exec();

    if (resultado.deletedCount === 0) {
      throw new NotFoundException('Ideia não encontrada');
    }
  }
}
