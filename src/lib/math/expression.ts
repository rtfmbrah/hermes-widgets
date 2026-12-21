type Fn = (x: number) => number

interface FnDef {
  arity: number
  fn: (...args: number[]) => number
}

const FUNCTIONS: Record<string, FnDef> = {
  sin: { arity: 1, fn: Math.sin },
  cos: { arity: 1, fn: Math.cos },
  tan: { arity: 1, fn: Math.tan },
  cot: { arity: 1, fn: a => 1 / Math.tan(a) },
  sec: { arity: 1, fn: a => 1 / Math.cos(a) },
  csc: { arity: 1, fn: a => 1 / Math.sin(a) },
  asin: { arity: 1, fn: Math.asin },
  acos: { arity: 1, fn: Math.acos },
  atan: { arity: 1, fn: Math.atan },
  sinh: { arity: 1, fn: Math.sinh },
  cosh: { arity: 1, fn: Math.cosh },
  tanh: { arity: 1, fn: Math.tanh },
  exp: { arity: 1, fn: Math.exp },
  ln: { arity: 1, fn: Math.log },
  log: { arity: 1, fn: Math.log10 },
  sqrt: { arity: 1, fn: Math.sqrt },
  cbrt: { arity: 1, fn: Math.cbrt },
  abs: { arity: 1, fn: Math.abs },
  floor: { arity: 1, fn: Math.floor },
  ceil: { arity: 1, fn: Math.ceil },
  round: { arity: 1, fn: Math.round },
  sign: { arity: 1, fn: Math.sign },
  min: { arity: 2, fn: (a, b) => Math.min(a, b) },
  max: { arity: 2, fn: (a, b) => Math.max(a, b) },
  pow: { arity: 2, fn: (a, b) => Math.pow(a, b) },
  atan2: { arity: 2, fn: (a, b) => Math.atan2(a, b) },
  mod: { arity: 2, fn: (a, b) => a - b * Math.floor(a / b) },
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
}

const LATEX_PASS_THROUGH = new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sinh', 'cosh', 'tanh',
  'exp', 'ln', 'log', 'sqrt', 'abs', 'floor', 'ceil', 'round', 'min', 'max', 'pow',
])

function readGroup(s: string, i: number): { content: string, end: number } | null {
  let k = i
  while (k < s.length && /\s/.test(s[k]!)) k++
  if (s[k] !== '{') return null
  let depth = 0
  for (let j = k; j < s.length; j++) {
    const ch = s[j]
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return { content: s.slice(k + 1, j), end: j + 1 }
    }
  }
  throw new Error('Geschweifte Klammer ist nicht geschlossen.')
}

function latexToExpr(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const ch = src[i]!
    if (ch !== '\\') {
      if (ch === '{') out += '('
      else if (ch === '}') out += ')'
      else out += ch
      i++
      continue
    }
    let j = i + 1
    while (j < src.length && /[a-zA-Z]/.test(src[j]!)) j++
    const name = src.slice(i + 1, j)
    if (!name) {
      const next = src[j]
      if (next === ',' || next === ';' || next === ':' || next === ' ')
        i = j + 1
      else if (next === '{') { out += '('; i = j + 1 }
      else if (next === '}') { out += ')'; i = j + 1 }
      else i = j
      continue
    }
    if (name === 'operatorname') {
      const g = readGroup(src, j)
      if (!g) throw new Error('\\operatorname braucht ein Argument.')
      out += g.content.trim()
      i = g.end
      continue
    }
    if (name === 'left' || name === 'right' || name === 'big' || name === 'Big' || name === 'bigg' || name === 'Bigg') {
      i = j
      if (src[j] === '.') i = j + 1
      continue
    }
    if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
      const a = readGroup(src, j)
      if (!a) throw new Error('\\frac braucht zwei Argumente in Klammern.')
      const b = readGroup(src, a.end)
      if (!b) throw new Error('\\frac braucht zwei Argumente in Klammern.')
      out += `((${latexToExpr(a.content)})/(${latexToExpr(b.content)}))`
      i = b.end
      continue
    }
    if (name === 'sqrt') {
      let k = j
      let root: string | null = null
      while (k < src.length && /\s/.test(src[k]!)) k++
      if (src[k] === '[') {
        const close = src.indexOf(']', k)
        if (close < 0) throw new Error('\\sqrt[...] ist nicht geschlossen.')
        root = src.slice(k + 1, close)
        k = close + 1
      }
      const g = readGroup(src, k)
      if (!g) { out += 'sqrt'; i = j; continue }
      const inner = latexToExpr(g.content)
      out += root ? `((${inner})^(1/(${latexToExpr(root)})))` : `sqrt(${inner})`
      i = g.end
      continue
    }
    if (name === 'cdot' || name === 'times' || name === 'ast') { out += '*'; i = j; continue }
    if (name === 'div') { out += '/'; i = j; continue }
    if (name === 'pi') { out += 'pi'; i = j; continue }
    if (name === 'tau') { out += 'tau'; i = j; continue }
    if (name === 'e') { out += 'e'; i = j; continue }
    if (name === 'quad' || name === 'qquad') { out += ' '; i = j; continue }
    if (name === 'arcsin') { out += 'asin'; i = j; continue }
    if (name === 'arccos') { out += 'acos'; i = j; continue }
    if (name === 'arctan') { out += 'atan'; i = j; continue }
    if (LATEX_PASS_THROUGH.has(name)) { out += name; i = j; continue }
    throw new Error(`Unbekannter Befehl: \\${name}`)
  }
  return out
}

export function latexToPlain(raw: string): string {
  let s = raw.trim()
  s = s.replace(/^\s*(?:[a-zA-Z]\w*\s*\(\s*x\s*\)|y)\s*=\s*/i, '')
  s = s.replace(/\$\$?/g, ' ').replace(/\\\(|\\\)|\\\[|\\\]/g, ' ')
  s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/·/g, '*')
  return latexToExpr(s).trim()
}

type Token
  = | { kind: 'num', value: number }
    | { kind: 'name', value: string }
    | { kind: 'op', value: string }
    | { kind: 'lparen' }
    | { kind: 'rparen' }
    | { kind: 'comma' }

function tokenize(src: string): Token[] {
  const s = src.replace(/\*\*/g, '^')
  const tokens: Token[] = []
  let i = 0
  while (i < s.length) {
    const ch = s[i]!
    if (/\s/.test(ch)) { i++; continue }
    if (/[0-9.]/.test(ch)) {
      const m = /^(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i))
      if (!m) throw new Error(`Ungültige Zahl bei „${s.slice(i, i + 6)}".`)
      tokens.push({ kind: 'num', value: Number(m[0]) })
      i += m[0].length
      continue
    }
    if (/[a-zA-Z]/.test(ch)) {
      const m = /^[a-zA-Z]+/.exec(s.slice(i))!
      tokens.push({ kind: 'name', value: m[0].toLowerCase() })
      i += m[0].length
      continue
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') { tokens.push({ kind: 'op', value: ch }); i++; continue }
    if (ch === '(') { tokens.push({ kind: 'lparen' }); i++; continue }
    if (ch === ')') { tokens.push({ kind: 'rparen' }); i++; continue }
    if (ch === ',') { tokens.push({ kind: 'comma' }); i++; continue }
    throw new Error(`Unerwartetes Zeichen: „${ch}".`)
  }
  return tokens
}

class Parser {
  private pos = 0
  constructor(private tokens: Token[]) {}

  private peek(): Token | undefined { return this.tokens[this.pos] }
  private next(): Token | undefined { return this.tokens[this.pos++] }
  private matchOp(op: string): boolean {
    const t = this.peek()
    if (t && t.kind === 'op' && t.value === op) { this.pos++; return true }
    return false
  }

  parse(): Fn {
    const fn = this.parseAdditive()
    if (this.pos < this.tokens.length) throw new Error('Ausdruck konnte nicht vollständig gelesen werden.')
    return fn
  }

  private parseAdditive(): Fn {
    let left = this.parseMultiplicative()
    for (;;) {
      if (this.matchOp('+')) { const r = this.parseMultiplicative(); const l = left; left = x => l(x) + r(x) }
      else if (this.matchOp('-')) { const r = this.parseMultiplicative(); const l = left; left = x => l(x) - r(x) }
      else return left
    }
  }

  private startsFactor(t: Token | undefined): boolean {
    return !!t && (t.kind === 'num' || t.kind === 'name' || t.kind === 'lparen')
  }

  private parseMultiplicative(): Fn {
    let left = this.parseUnary()
    for (;;) {
      if (this.matchOp('*')) { const r = this.parseUnary(); const l = left; left = x => l(x) * r(x) }
      else if (this.matchOp('/')) { const r = this.parseUnary(); const l = left; left = x => l(x) / r(x) }
      else if (this.startsFactor(this.peek())) { const r = this.parseUnary(); const l = left; left = x => l(x) * r(x) }
      else return left
    }
  }

  private parseUnary(): Fn {
    if (this.matchOp('-')) { const inner = this.parseUnary(); return x => -inner(x) }
    if (this.matchOp('+')) return this.parseUnary()
    return this.parsePower()
  }

  private parsePower(): Fn {
    let base = this.parsePrimary()
    if (this.matchOp('^')) {
      const exponent = this.parseUnary()
      const b = base
      base = x => Math.pow(b(x), exponent(x))
    }
    return base
  }

  private parsePrimary(): Fn {
    const t = this.next()
    if (!t) throw new Error('Ausdruck endet zu früh.')
    if (t.kind === 'num') { const v = t.value; return () => v }
    if (t.kind === 'lparen') {
      const inner = this.parseAdditive()
      const close = this.next()
      if (!close || close.kind !== 'rparen') throw new Error('Klammer nicht geschlossen.')
      return inner
    }
    if (t.kind === 'name') {
      const name = t.value
      if (name === 'x') return x => x
      if (name in CONSTANTS) { const v = CONSTANTS[name]!; return () => v }
      const def = FUNCTIONS[name]
      if (!def) throw new Error(`Unbekannter Ausdruck: ${name}`)
      if (this.peek()?.kind === 'lparen') {
        this.next()
        const args: Fn[] = []
        if (this.peek()?.kind !== 'rparen') {
          args.push(this.parseAdditive())
          while (this.peek()?.kind === 'comma') { this.next(); args.push(this.parseAdditive()) }
        }
        const close = this.next()
        if (!close || close.kind !== 'rparen') throw new Error(`Schließende Klammer für ${name}() fehlt.`)
        if (args.length !== def.arity) throw new Error(`${name}() erwartet ${def.arity} Argument(e).`)
        const fn = def.fn
        return x => fn(...args.map(a => a(x)))
      }
      throw new Error(`${name} braucht Klammern, z. B. ${name}(x).`)
    }
    throw new Error('Unerwartetes Zeichen im Ausdruck.')
  }
}

export interface CompiledExpression {
  ok: boolean
  error?: string
  evaluate?: Fn
}

export function compileExpression(raw: string): CompiledExpression {
  try {
    const plain = latexToPlain(raw)
    if (!plain) return { ok: false, error: 'Leerer Ausdruck.' }
    const ast = new Parser(tokenize(plain)).parse()
    return { ok: true, evaluate: ast }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Ungültiger Ausdruck.' }
  }
}
