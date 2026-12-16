import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
import { Comentario, ComentarioSchema } from "./comentario.schema";

export type IdeiaDocument = HydratedDocument<Ideia>;

@Schema({
    collection: 'ideias',
    versionKey: false,
    timestamps: {createdAt: 'criadoEm', updatedAt: 'atualizadoEm'},
})

export class Ideia {
    @Prop({required: true, trim: true, maxlength: 80})
    titulo:string;

    @Prop({trim: true, maxlength: 500})
    descricao:string;

    @Prop({required:true, trim:true})
    autor:string;

    @Prop({type: [String], default: []})
    tags:string[];

    @Prop({type: Number, default: 0})
    curtidas:number;

    @Prop({type: [ComentarioSchema], default: []})
    comentarios:Comentario[];

    criadoEm?: Date;
    atualizadoEm?: Date;
    
}

export const IdeiaSchema = SchemaFactory.createForClass(Ideia);
IdeiaSchema.index({ tags:1 })