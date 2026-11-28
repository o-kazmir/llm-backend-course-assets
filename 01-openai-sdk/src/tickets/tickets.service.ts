import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { zodTextFormat } from 'openai/helpers/zod';
import { LlmService } from '../llm/llm.service.js';
import { classifyTicketPrompt } from '../prompts/classify-ticket.prompt.js';
import { draftReplyPrompt } from '../prompts/draft-reply.prompt.js';
import { TicketClassification } from './classification.schema.js';

@Injectable()
export class TicketsService {
  constructor(private readonly llm: LlmService) {}

  draftReply(message: string) {
    return this.llm.generate(draftReplyPrompt, { message });
  }

  async classify(message: string): Promise<TicketClassification> {
    const response = await this.llm.openai.responses.parse({
      model: this.llm.model,
      instructions: classifyTicketPrompt.instructions,
      input: classifyTicketPrompt.render({ message }),
      text: {
        format: zodTextFormat(TicketClassification, 'ticket_classification'),
      },
      max_output_tokens: 2_000,
    });
    this.llm.logUsage(classifyTicketPrompt, response);

    // Відповідь обрізана лімітом токенів: JSON неповний
    if (response.status === 'incomplete') {
      throw new UnprocessableEntityException(
        `Модель не завершила відповідь: ${response.incomplete_details?.reason}`,
      );
    }
    // Модель відмовилась відповідати (наприклад, через політику безпеки)
    const refusal = response.output
      .flatMap((item) => (item.type === 'message' ? item.content : []))
      .find((part) => part.type === 'refusal');
    if (refusal)
      throw new UnprocessableEntityException(
        `Модель відмовилась: ${refusal.refusal}`,
      );

    // output_parsed уже пройшов перевірку схемою Zod
    return response.output_parsed!;
  }
}
