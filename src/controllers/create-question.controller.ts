import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { CurrentUser } from '@/auth/current-user-decorator';
import type { UserPayload } from '@/auth/jwt.strategy';
import z from 'zod';
import { ZodValidationPipe } from '@/pipes/zod-validation-pipe';
import { PrismaService } from '@/prisma/prisma.service';

type CreateQuestionBodySchema = z.infer<typeof createQuestionBodySchema>;

const createQuestionBodySchema = z.object({
  title: z.string(),
  content: z.string(),
});

const BodyValidationPipe = new ZodValidationPipe(createQuestionBodySchema);

@Controller('/questions')
@UseGuards(JwtAuthGuard)
export class CreateQuestionController {
  constructor(private prisma: PrismaService) {}

  toSlug(title: string): string {
    return title
      .normalize('NFD') // separa acentos
      .replace(/[\u0300-\u036f]/g, '') // remove diacríticos
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '') // remove caracteres inválidos
      .replace(/\s+/g, '-') // espaços → hífen
      .replace(/-+/g, '-') // múltiplos hífens → um
      .replace(/^-+|-+$/g, ''); // trim de hífens
  }

  @Post()
  async handle(
    @Body(BodyValidationPipe) body: CreateQuestionBodySchema,
    @CurrentUser() user: UserPayload,
  ) {
    const { title, content } = body;
    const slug = this.toSlug(title);

    await this.prisma.question.create({
      data: {
        title,
        content,
        authorId: user.sub,
        slug,
      },
    });
  }
}
