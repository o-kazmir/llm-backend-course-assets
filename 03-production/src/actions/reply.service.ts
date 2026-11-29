import { Injectable, Logger } from '@nestjs/common';
import { LlmService } from '../llm/llm.service.js';
import type { ReplyAction } from '../policy/action.js';
import { customerReplyPrompt } from '../prompts/customer-reply.prompt.js';
import { describeAction } from './describe-action.js';

const LINK = /https?:\/\/|www\./i;

@Injectable()
export class ReplyService {
  private readonly logger = new Logger(ReplyService.name);

  constructor(private readonly llm: LlmService) {}

  /** Лист пишемо після дії і лише з її фактів. */
  async write(message: string, action: ReplyAction): Promise<string> {
    const facts = describeAction(action);
    const answer = await this.llm.generate(customerReplyPrompt, {
      message,
      facts,
    });

    // Ми ніколи не надсилаємо посилань. Якщо модель його вставила, клієнт отримає голі факти
    if (LINK.test(answer.data)) {
      this.logger.warn(
        'У листі знайдено посилання, надсилаємо факти без тексту моделі',
      );
      return facts;
    }
    return answer.data;
  }
}
