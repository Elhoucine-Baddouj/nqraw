export type AngleMode = "deg" | "rad";

type Token =
  | { type: "num"; value: string }
  | { type: "ident"; value: string }
  | { type: "op"; value: "+" | "-" | "*" | "/" | "^" }
  | { type: "lparen" }
  | { type: "rparen" }
  | { type: "bang" }
  | { type: "percent" };

const FUNCTIONS = new Set(["sin", "cos", "tan", "asin", "acos", "atan", "ln", "log", "sqrt", "abs", "exp"]);
const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E };

function tokenize(raw: string): Token[] {
  // Les symboles × et "x" minuscule ne sont PAS interchangeables ici : "x" doit rester tel quel,
  // sinon il casserait le nom de la fonction "exp" (qui contient un "x") en la transformant en "e*p".
  const source = raw.replace(/π/g, "pi").replace(/√/g, "sqrt").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").toLowerCase();
  const tokens: Token[] = [];
  let i = 0;
  while (i < source.length) {
    const c = source[i]!;
    if (/\s/.test(c)) {
      i += 1;
    } else if (/[0-9.]/.test(c)) {
      let j = i + 1;
      while (j < source.length && /[0-9.]/.test(source[j]!)) j += 1;
      tokens.push({ type: "num", value: source.slice(i, j) });
      i = j;
    } else if (/[a-z]/.test(c)) {
      let j = i + 1;
      while (j < source.length && /[a-z]/.test(source[j]!)) j += 1;
      tokens.push({ type: "ident", value: source.slice(i, j) });
      i = j;
    } else if (c === "(") {
      tokens.push({ type: "lparen" });
      i += 1;
    } else if (c === ")") {
      tokens.push({ type: "rparen" });
      i += 1;
    } else if (c === "!") {
      tokens.push({ type: "bang" });
      i += 1;
    } else if (c === "%") {
      tokens.push({ type: "percent" });
      i += 1;
    } else if (c === "+" || c === "-" || c === "*" || c === "/" || c === "^") {
      tokens.push({ type: "op", value: c });
      i += 1;
    } else {
      throw new Error(`Unexpected character: "${c}"`);
    }
  }
  return tokens;
}

function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) throw new Error("Factorial is only defined for non-negative integers");
  if (n > 170) throw new Error("Number too large");
  let result = 1;
  for (let i = 2; i <= n; i += 1) result *= i;
  return result;
}

function toRadians(value: number, mode: AngleMode): number {
  return mode === "deg" ? (value * Math.PI) / 180 : value;
}

function fromRadians(value: number, mode: AngleMode): number {
  return mode === "deg" ? (value * 180) / Math.PI : value;
}

function applyFunction(name: string, arg: number, mode: AngleMode): number {
  switch (name) {
    case "sin":
      return Math.sin(toRadians(arg, mode));
    case "cos":
      return Math.cos(toRadians(arg, mode));
    case "tan":
      return Math.tan(toRadians(arg, mode));
    case "asin":
      return fromRadians(Math.asin(arg), mode);
    case "acos":
      return fromRadians(Math.acos(arg), mode);
    case "atan":
      return fromRadians(Math.atan(arg), mode);
    case "ln":
      return Math.log(arg);
    case "log":
      return Math.log10(arg);
    case "sqrt":
      return Math.sqrt(arg);
    case "abs":
      return Math.abs(arg);
    case "exp":
      return Math.exp(arg);
    default:
      throw new Error(`Unknown function: "${name}"`);
  }
}

/** Analyseur récursif descendant : +/- plus faible, puis * et / (avec multiplication implicite,
 * ex. "2pi" ou "2(3+4)"), puis ^ (associatif à droite), puis unaire, puis postfixe (! et %). */
class Parser {
  private pos = 0;
  constructor(
    private readonly tokens: Token[],
    private readonly angleMode: AngleMode,
  ) {}

  get consumedAll(): boolean {
    return this.pos === this.tokens.length;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private next(): Token {
    const token = this.tokens[this.pos];
    if (!token) throw new Error("Incomplete expression");
    this.pos += 1;
    return token;
  }

  parseExpression(): number {
    let value = this.parseTerm();
    for (;;) {
      const token = this.peek();
      if (token?.type === "op" && (token.value === "+" || token.value === "-")) {
        this.next();
        const rhs = this.parseTerm();
        value = token.value === "+" ? value + rhs : value - rhs;
      } else {
        return value;
      }
    }
  }

  private startsFactor(token: Token | undefined): boolean {
    return !!token && (token.type === "num" || token.type === "ident" || token.type === "lparen");
  }

  private parseTerm(): number {
    let value = this.parsePower();
    for (;;) {
      const token = this.peek();
      if (token?.type === "op" && (token.value === "*" || token.value === "/")) {
        this.next();
        const rhs = this.parsePower();
        value = token.value === "*" ? value * rhs : value / rhs;
      } else if (this.startsFactor(token)) {
        value *= this.parsePower();
      } else {
        return value;
      }
    }
  }

  private parsePower(): number {
    const base = this.parseUnary();
    if (this.peek()?.type === "op" && (this.peek() as { value: string }).value === "^") {
      this.next();
      return Math.pow(base, this.parsePower());
    }
    return base;
  }

  private parseUnary(): number {
    const token = this.peek();
    if (token?.type === "op" && (token.value === "-" || token.value === "+")) {
      this.next();
      const value = this.parseUnary();
      return token.value === "-" ? -value : value;
    }
    return this.parsePostfix();
  }

  private parsePostfix(): number {
    let value = this.parsePrimary();
    for (;;) {
      const token = this.peek();
      if (token?.type === "bang") {
        this.next();
        value = factorial(value);
      } else if (token?.type === "percent") {
        this.next();
        value = value / 100;
      } else {
        return value;
      }
    }
  }

  private expectRparen(): void {
    if (this.peek()?.type !== "rparen") throw new Error("Missing closing parenthesis");
    this.next();
  }

  private parsePrimary(): number {
    const token = this.next();
    if (token.type === "num") return Number(token.value);
    if (token.type === "lparen") {
      const value = this.parseExpression();
      this.expectRparen();
      return value;
    }
    if (token.type === "ident") {
      if (token.value in CONSTANTS) return CONSTANTS[token.value]!;
      if (FUNCTIONS.has(token.value)) {
        if (this.peek()?.type !== "lparen") throw new Error(`Expected "(" after "${token.value}"`);
        this.next();
        const arg = this.parseExpression();
        this.expectRparen();
        return applyFunction(token.value, arg, this.angleMode);
      }
      throw new Error(`Unknown identifier: "${token.value}"`);
    }
    throw new Error("Invalid expression");
  }
}

/** Referme automatiquement les parenthèses laissées ouvertes (ex. "sin(30" -> "sin(30)") : plus
 * tolérant qu'une erreur de syntaxe pour un calcul tapé/composé bouton par bouton. */
export function autoCloseParens(expression: string): string {
  let depth = 0;
  for (const char of expression) {
    if (char === "(") depth += 1;
    else if (char === ")") depth = Math.max(0, depth - 1);
  }
  return expression + ")".repeat(depth);
}

export function evaluateExpression(input: string, angleMode: AngleMode): number {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Empty expression");
  const tokens = tokenize(autoCloseParens(trimmed));
  const parser = new Parser(tokens, angleMode);
  const result = parser.parseExpression();
  if (!parser.consumedAll) throw new Error("Invalid expression");
  if (!Number.isFinite(result)) throw new Error("Undefined result");
  return result;
}

/** Inverse le signe du dernier nombre en fin d'expression (le bouton +/- n'a pas de curseur à
 * déplacer, donc il n'agit que sur le nombre qui vient d'être saisi). */
export function toggleTrailingSign(expression: string): string {
  const match = expression.match(/(-?\d+\.?\d*)$/);
  if (!match) return `${expression}-`;
  const token = match[0];
  const start = expression.length - token.length;
  const toggled = token.startsWith("-") ? token.slice(1) : `-${token}`;
  return expression.slice(0, start) + toggled;
}
