import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { Types } from 'mongoose';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

@Injectable()
export class ParseObjectIdPipe
  implements PipeTransform<string, Types.ObjectId>
{
  transform(value: string): Types.ObjectId {
    if (!OBJECT_ID_PATTERN.test(value)) {
      throw new NotFoundException('Identificador inválido');
    }

    return new Types.ObjectId(value);
  }
}
