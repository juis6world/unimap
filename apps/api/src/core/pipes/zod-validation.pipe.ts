import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ZodError, ZodSchema } from 'zod';

/**
 * Глобальний pipe для валідації аргументів через Zod.
 *
 * Працює сумісно з `nestjs-zod` `createZodDto()`:
 *   - якщо у metatype передано Zod-схему (статичне поле `schema`), вона використовується для парсингу;
 *   - інакше — payload пропускається без змін (Nest сам не знає схеми primitive-ів).
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    const schema = this.extractSchema(metadata);
    if (!schema) {
      return value;
    }

    try {
      return schema.parse(value);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({
          message: 'Validation failed',
          error: 'Bad Request',
          details: error.issues,
        });
      }
      throw error;
    }
  }

  private extractSchema(metadata: ArgumentMetadata): ZodSchema | null {
    const metatype = metadata.metatype as unknown as { schema?: ZodSchema } | undefined;
    return metatype?.schema ?? null;
  }
}
