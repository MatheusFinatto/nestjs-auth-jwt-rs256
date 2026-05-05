import { Controller, Get, Query } from '@nestjs/common';
import { ZodValidationPipe } from '@/pipes/zod-validation-pipe';
import { PrismaService } from '@/prisma/prisma.service';
import z from 'zod';

const PageQueryParamSchema = z
  .string()
  .optional()
  .default('1')
  .transform(Number)
  .pipe(z.number().min(1));
type PageQueryParamSchema = z.infer<typeof PageQueryParamSchema>;

const QueryValidationPipe = new ZodValidationPipe(PageQueryParamSchema);

@Controller('/questions')
export class GetRecentQuestionsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async handle(@Query('page', QueryValidationPipe) page: PageQueryParamSchema) {
    const perPage = 10;

    const questions = await this.prisma.question.findMany({
      orderBy: { createdAt: 'desc' },
      take: perPage,
      skip: (page - 1) * perPage,
    });

    return { questions };
  }
}
