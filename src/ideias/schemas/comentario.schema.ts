import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ComentarioDocument = HydratedDocument<Comentario>;

@Schema({ _id: true })
export class Comentario {
  @Prop({ required: true, trim: true })
  autor: string;

  @Prop({ required: true, trim: true })
  texto: string;

  @Prop({ type: Date, required: true })
  criadoEm: Date;
}

export const ComentarioSchema = SchemaFactory.createForClass(Comentario);