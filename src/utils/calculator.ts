export type CalcOperator = '+' | '-' | '*' | '/';

export interface CalcEvaluation {
  ok: boolean;
  value: number;
  error?: string;
}

const OPERATORS = new Set<string>(['+', '-', '*', '/']);

const DISPLAY_OP: Record<CalcOperator, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
};

export function hasCalculatorOperator(expr: string): boolean {
  for (let i = 0; i < expr.length; i += 1) {
    if (OPERATORS.has(expr[i])) return true;
  }
  return false;
}

export function appendDigitToExpression(expr: string, digit: string): string {
  // Find current trailing operand (after the last operator)
  let lastOpIdx = -1;
  for (let i = expr.length - 1; i >= 0; i -= 1) {
    if (OPERATORS.has(expr[i])) {
      lastOpIdx = i;
      break;
    }
  }
  const prefix = expr.slice(0, lastOpIdx + 1);
  const currentOperand = expr.slice(lastOpIdx + 1);

  if (currentOperand.length >= 11) return expr;

  if (currentOperand === '') {
    if (digit === '00' || digit === '000') return expr;
    if (digit === '0') {
      return prefix !== '' ? prefix + '0' : expr;
    }
    return prefix + digit;
  }

  if (currentOperand === '0') {
    if (digit === '0' || digit === '00' || digit === '000') return expr;
    return prefix + digit;
  }

  const nextOperand = (currentOperand + digit).slice(0, 11);
  return prefix + nextOperand;
}

export function appendOperatorToExpression(expr: string, op: CalcOperator): string {
  if (!expr) return expr;
  const lastChar = expr[expr.length - 1];
  if (OPERATORS.has(lastChar)) {
    return expr.slice(0, -1) + op;
  }
  return expr + op;
}

export function backspaceExpression(expr: string): string {
  return expr.slice(0, -1);
}

export function evaluateExpression(rawExpr: string): CalcEvaluation {
  // Strip trailing operator if user evaluates or saves mid-operator
  let expr = rawExpr.trim();
  while (expr.length > 0 && OPERATORS.has(expr[expr.length - 1])) {
    expr = expr.slice(0, -1);
  }

  if (!expr) {
    return { ok: true, value: 0 };
  }

  // Tokenize numbers and operators
  const numbers: number[] = [];
  const ops: CalcOperator[] = [];
  let numBuf = '';

  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (OPERATORS.has(ch)) {
      if (!numBuf) {
        return { ok: false, value: 0, error: 'Ekspresi tidak valid' };
      }
      numbers.push(Number(numBuf));
      ops.push(ch as CalcOperator);
      numBuf = '';
    } else if (ch >= '0' && ch <= '9') {
      numBuf += ch;
    } else {
      return { ok: false, value: 0, error: 'Karakter tidak valid' };
    }
  }

  if (numBuf) {
    numbers.push(Number(numBuf));
  }

  if (numbers.length === 0 || numbers.some((n) => !Number.isFinite(n))) {
    return { ok: false, value: 0, error: 'Nominal tidak valid' };
  }

  // First pass: multiplication and division left-to-right
  const reducedNumbers: number[] = [numbers[0]];
  const reducedOps: ('+' | '-')[] = [];

  for (let i = 0; i < ops.length; i += 1) {
    const op = ops[i];
    const rhs = numbers[i + 1];
    if (op === '*') {
      const lhs = reducedNumbers.pop()!;
      reducedNumbers.push(lhs * rhs);
    } else if (op === '/') {
      if (rhs === 0) {
        return { ok: false, value: 0, error: 'Tidak bisa membagi dengan 0' };
      }
      const lhs = reducedNumbers.pop()!;
      reducedNumbers.push(lhs / rhs);
    } else {
      reducedOps.push(op);
      reducedNumbers.push(rhs);
    }
  }

  // Second pass: addition and subtraction left-to-right
  let result = reducedNumbers[0];
  for (let i = 0; i < reducedOps.length; i += 1) {
    const rhs = reducedNumbers[i + 1];
    result = reducedOps[i] === '+' ? result + rhs : result - rhs;
  }

  if (!Number.isFinite(result)) {
    return { ok: false, value: 0, error: 'Hasil terlalu besar' };
  }

  return {
    ok: true,
    value: Math.round(result),
  };
}

export function formatCalculatorExpression(expr: string): string {
  if (!expr) return '';
  let out = '';
  let numBuf = '';

  const flushNum = () => {
    if (!numBuf) return;
    const n = Number(numBuf);
    out += Number.isFinite(n) ? new Intl.NumberFormat('id-ID').format(n) : numBuf;
    numBuf = '';
  };

  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (OPERATORS.has(ch)) {
      flushNum();
      out += ` ${DISPLAY_OP[ch as CalcOperator]} `;
    } else {
      numBuf += ch;
    }
  }
  flushNum();

  return out;
}
