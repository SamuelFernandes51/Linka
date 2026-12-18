import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Ideia, IdeiaSchema } from './schemas/ideia.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Ideia.name, schema: IdeiaSchema }]),
  ],
})
export class IdeiasModule {}
