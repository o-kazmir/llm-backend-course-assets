import { Injectable } from '@nestjs/common';
import { LlmService } from '../llm/llm.service.js';
import type { ReplyAction } from '../policy/action.js';
import { customerReplyPrompt } from '../prompts/customer-reply.prompt.js';
import { describeAction } from './describe-action.js';

@Injectable()
export class ReplyService {
  constructor(private readonly llm: LlmService) {}

  /** Лист пишемо після дії і лише з її фактів. */
  write(message: string, action: ReplyAction): Promise<string> {
    return this.llm.generate(customerReplyPrompt, {
      message,
      facts: describeAction(action),
    });
  }
}
