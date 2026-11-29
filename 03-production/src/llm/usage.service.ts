import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service.js';
import type { Prompt } from '../prompts/prompt.js';
import type { LlmAnswer } from './llm-provider.js';
import { costUsd, hasPrice } from './pricing.js';

/** Облік кожного виклику моделі і денний бюджет. */
@Injectable()
export class UsageService {
  private readonly logger = new Logger(UsageService.name);
  private readonly dailyBudgetUsd: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.dailyBudgetUsd = Number(config.get('DAILY_BUDGET_USD', 5));
  }

  async record(
    prompt: Prompt<never>,
    answer: LlmAnswer<unknown>,
  ): Promise<void> {
    const { usage, model } = answer;
    const cost = costUsd(model, usage);
    if (!hasPrice(model)) {
      this.logger.warn(
        `Немає ціни для ${model}: додайте її в pricing.ts, інакше бюджет не працює`,
      );
    }
    this.logger.log(
      `${prompt.name}@v${prompt.version} model=${model} in=${usage.inputTokens} ` +
        `cached=${usage.cachedTokens} out=${usage.outputTokens} cost=$${cost.toFixed(5)}`,
    );
    await this.prisma.llmCall.create({
      data: {
        prompt: `${prompt.name}@v${prompt.version}`,
        model,
        inputTokens: usage.inputTokens,
        cachedTokens: usage.cachedTokens,
        outputTokens: usage.outputTokens,
        costUsd: cost,
      },
    });
  }

  async isBudgetExceeded(): Promise<boolean> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const spent = await this.prisma.llmCall.aggregate({
      where: { createdAt: { gte: startOfDay } },
      _sum: { costUsd: true },
    });
    return (spent._sum.costUsd ?? 0) >= this.dailyBudgetUsd;
  }
}
