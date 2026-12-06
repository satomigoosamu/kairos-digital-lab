/**
 * Kairos Digital Lab — P0-03 G19 basic calculator core (candidate, not production-connected)
 *
 * Supported grammar:
 *  expression := term (('+' | '-') term)*
 *  term       := unary (('*' | '/') unary)*
 *  unary      := ('+' | '-') unary | postfix
 *  postfix    := primary ('%')?
 *  primary    := decimal | '(' expression ')'
 *
 * Percentage is a unary postfix: 10% = 0.1, so 200+10% = 200.1.
 * Engineering formulas, degree/radian and trigonometry are NOT implemented.
 * No eval(), Function(), third-party libraries or hidden fallbacks.
 */

const MAX_INPUT_LENGTH = 160;
const MAX_TOKENS = 100;
const MAX_LITERAL_DIGITS = 30;
const MAX_NESTING = 24;
const MAX_INTERNAL_DIGITS = 90;
const MAX_DISPLAY_INTEGER_DIGITS = 24;
const DEFAULT_FRACTION_DIGITS = 12;

export class CalculatorError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CalculatorError';
    this.code = code;
  }
}

const failure = (code, message) => { throw new CalculatorError(code, message); };
const absolute = (x) => x < 0n ? -x : x;

function gcd(a, b) {
  a = absolute(a);
  b = absolute(b);
  while (b !== 0n) [a, b] = [b, a % b];
  return a || 1n;
}

function rational(n, d = 1n) {
  if (d === 0n) failure('DIVIDE_BY_ZERO', '不可除以零');
  if (d < 0n) { n = -n; d = -d; }
  const factor = gcd(n, d);
  n /= factor;
  d /= factor;
  if (absolute(n).toString().length > MAX_INTERNAL_DIGITS || d.toString().length > MAX_INTERNAL_DIGITS) {
    failure('RESULT_TOO_LARGE', '運算數值過大，請縮小輸入範圍');
  }
  return { n, d };
}

const add = (a, b) => rational(a.n * b.d + b.n * a.d, a.d * b.d);
const subtract = (a, b) => rational(a.n * b.d - b.n * a.d, a.d * b.d);
const multiply = (a, b) => rational(a.n * b.n, a.d * b.d);
const divide = (a, b) => rational(a.n * b.d, a.d * b.n);

function parseDecimal(raw) {
  const digits = raw.replace('.', '');
  if (digits.length > MAX_LITERAL_DIGITS) failure('INPUT_TOO_LARGE', '單一數值不可超過 30 位數字');
  const dotIndex = raw.indexOf('.');
  if (dotIndex === -1) return rational(BigInt(digits));
  const fractions = raw.length - dotIndex - 1;
  return rational(BigInt(digits), 10n ** BigInt(fractions));
}

function tokenize(source) {
  if (typeof source !== 'string') failure('INVALID_INPUT', '請輸入算式文字');
  const normalized = source.normalize('NFKC').replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-');
  if (!normalized.trim()) failure('EMPTY_EXPRESSION', '請輸入算式');
  if (normalized.length > MAX_INPUT_LENGTH) failure('INPUT_TOO_LONG', '算式不可超過 160 個字元');
  const tokens = [];
  for (let i = 0; i < normalized.length;) {
    const c = normalized[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) {
      const match = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(normalized.slice(i));
      if (!match) failure('INVALID_NUMBER', '數字格式錯誤');
      tokens.push({ type: 'number', value: match[0] });
      i += match[0].length;
    } else if ('+-*/()%'.includes(c)) {
      tokens.push({ type: c });
      i++;
    } else {
      failure('INVALID_CHARACTER', `不支援的字元：「${c}」`);
    }
    if (tokens.length > MAX_TOKENS) failure('TOO_MANY_TOKENS', '算式過於複雜');
  }
  return tokens;
}

function parse(tokens) {
  let cursor = 0;
  let depth = 0;
  const peek = () => tokens[cursor]?.type;
  const consume = (type) => {
    if (peek() !== type) failure('SYNTAX_ERROR', '算式格式不完整或有多餘符號');
    return tokens[cursor++];
  };

  function expression() {
    let left = term();
    while (peek() === '+' || peek() === '-') {
      const op = tokens[cursor++].type;
      const right = term();
      left = op === '+' ? add(left, right) : subtract(left, right);
    }
    return left;
  }
  function term() {
    let left = unary();
    while (peek() === '*' || peek() === '/') {
      const op = tokens[cursor++].type;
      const right = unary();
      left = op === '*' ? multiply(left, right) : divide(left, right);
    }
    return left;
  }
  function unary() {
    if (peek() === '+' || peek() === '-') {
      if (++depth > MAX_NESTING) failure('TOO_DEEP', '算式巢狀層數過多');
      const op = tokens[cursor++].type;
      const r = unary();
      depth--;
      return op === '-' ? rational(-r.n, r.d) : r;
    }
    return postfix();
  }
  function postfix() {
    let value = primary();
    if (peek() === '%') {
      cursor++;
      value = divide(value, rational(100n));
    }
    return value;
  }
  function primary() {
    if (peek() === 'number') return parseDecimal(consume('number').value);
    if (peek() === '(') {
      if (++depth > MAX_NESTING) failure('TOO_DEEP', '括號巢狀層數過多');
      consume('(');
      const value = expression();
      consume(')');
      depth--;
      return value;
    }
    failure('SYNTAX_ERROR', '算式格式不完整或有多餘符號');
  }
  const result = expression();
  if (cursor !== tokens.length) failure('SYNTAX_ERROR', '算式格式不完整或有多餘符號');
  return result;
}

function format(result, fractionDigits) {
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 15) {
    failure('INVALID_CONFIGURATION', '小數位數必須介於 0 到 15');
  }
  const negative = result.n < 0n;
  const magnitude = absolute(result.n);
  const scale = 10n ** BigInt(fractionDigits);
  const quotient = magnitude * scale / result.d;
  const remainder = magnitude * scale % result.d;
  const rounded = quotient + (remainder * 2n >= result.d ? 1n : 0n);
  const whole = rounded / scale;
  if (whole.toString().length > MAX_DISPLAY_INTEGER_DIGITS) {
    failure('RESULT_TOO_LARGE', '結果整數部分超過 24 位，無法安全顯示');
  }
  const fractional = fractionDigits ? (rounded % scale).toString().padStart(fractionDigits, '0').replace(/0+$/, '') : '';
  const text = `${negative && rounded !== 0n ? '-' : ''}${whole.toString()}${fractional ? '.' + fractional : ''}`;
  return { text, exact: remainder === 0n, approximate: remainder !== 0n, fractionDigits };
}

/**
 * @param {string} input Strictly finite-decimal arithmetic expression.
 * @param {{fractionDigits?:number}} options
 * @returns {{ok:true,expression:string,text:string,exact:boolean,approximate:boolean,fractionDigits:number}}
 * @throws {CalculatorError} deterministic public input errors; no silent numeric fallback.
 */
export function evaluateExpression(input, options = {}) {
  const tokens = tokenize(input);
  const fractionDigits = options?.fractionDigits ?? DEFAULT_FRACTION_DIGITS;
  const output = format(parse(tokens), fractionDigits);
  return { ok: true, expression: input, ...output };
}

/** For UI error reporting without exception-boundary concerns. */
export function safeEvaluate(input, options = {}) {
  try { return evaluateExpression(input, options); }
  catch (err) {
    if (err instanceof CalculatorError) return { ok: false, code: err.code, message: err.message };
    throw err;
  }
}
