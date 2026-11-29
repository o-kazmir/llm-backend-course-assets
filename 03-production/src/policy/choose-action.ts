import type { DecisionResult } from '../tickets/decision.service.js';
import { sendToOperator, type Action } from './action.js';
import { decideAction } from './decide-action.js';

/** Сумнів веде до людини, інакше вирішують правила. */
export function chooseAction(result: DecisionResult): Action {
  if (result.outcome === 'needs_review') {
    return sendToOperator(result.reasons.join('; '));
  }
  return decideAction(result.decision, result.order);
}
