import { Injectable, Logger } from '@nestjs/common';
import type OpenAI from 'openai';
import { LlmService } from '../llm/llm.service.js';
import { supportAgentPrompt } from '../prompts/support-agent.prompt.js';
import { TOOLS, ToolExecutor } from './tools.js';

// Запобіжник: модель може зациклитися, викликаючи інструменти знову і знову
const MAX_STEPS = 5;

export interface ToolStep {
  tool: string;
  args: string;
  result: unknown;
}

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    private readonly llm: LlmService,
    private readonly tools: ToolExecutor,
  ) {}

  async answer(message: string) {
    const input: OpenAI.Responses.ResponseInputItem[] = [
      { role: 'user', content: supportAgentPrompt.render({ message }) },
    ];
    const steps: ToolStep[] = [];

    for (let i = 0; i < MAX_STEPS; i++) {
      const response = await this.llm.openai.responses.create({
        model: this.llm.model,
        instructions: supportAgentPrompt.instructions,
        input,
        tools: TOOLS,
        max_output_tokens: 2_000,
      });
      this.llm.logUsage(supportAgentPrompt, response);

      const calls = response.output.filter(
        (item) => item.type === 'function_call',
      );
      // Інструменти більше не потрібні: це фінальна відповідь
      if (calls.length === 0) return { reply: response.output_text, steps };

      // Повертаємо моделі все, що вона згенерувала (разом з reasoning), і результати інструментів
      input.push(...(response.output as OpenAI.Responses.ResponseInputItem[]));
      for (const call of calls) {
        const result = this.tools.run(call.name, call.arguments);
        this.logger.log(`${call.name}(${call.arguments})`);
        steps.push({ tool: call.name, args: call.arguments, result });
        input.push({
          type: 'function_call_output',
          call_id: call.call_id,
          output: JSON.stringify(result),
        });
      }
    }

    return {
      reply:
        'Не вдалося обробити звернення автоматично, передаю його оператору.',
      steps,
    };
  }
}
