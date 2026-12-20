import z from 'zod';
import { BadRequestException } from '@nestjs/common';

export const validate = <T extends z.ZodType>(
  schema: T,
  data: unknown,
): z.infer<T> => {
  const result = schema.safeParse(data);
  if (!result.success) throw new BadRequestException(result.error);
  return result.data;
};
