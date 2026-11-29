import { Injectable } from '@nestjs/common';
import { LlmService } from '../llm/llm.service.js';
import { draftReplyPrompt } from '../prompts/draft-reply.prompt.js';

@Injectable()
export class TicketsService {
  constructor(private readonly llm: LlmService) {}

  draftReply(message: string) {
    return this.llm.generate(draftReplyPrompt, { message });
  }
}
