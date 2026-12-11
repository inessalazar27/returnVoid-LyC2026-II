/**
 * Analizador sintáctico del lenguaje NOEL (Especificación, sección 7).
 *
 * Gramática EBNF implementada:
 *
 *   programa   ::= "navidad" RUTA "!" bloque "fin_navidad"
 *   bloque     ::= sentencia*
 *   sentencia  ::= declaracion | asignacion | comando | condicional | bucle | plan
 *   declaracion::= "carta" (IDENT|UMBRAL) ":=" expresion "!"
 *                | "chimenea" CHIMENEA ":=" "(" expresion "," expresion ","
 *                  expresion ")" "!"
 *                | "regalo" CADENA ["," expresion] "!"
 *                | "ventisca" ":=" expresion "!"
 *   asignacion ::= (IDENT|UMBRAL) ":=" expresion "!"
 *   comando    ::= "armar_motores" "!"
 *                | "aterrizar_seguro" "!"
 *                | "cancelar_navidad" "!"
 *                | "despegar" "(" expresion ")" "!"
 *                | "mover_a" "(" lista_args ")" "!"
 *                | "activar_retorno_base" "(" ")" "!"
 *                | "liberar_carga" "(" ")" "!"
 *                | "lista_santa" "(" CADENA ["," expresion] ")" "!"
 *                | "descansar" "(" expresion ")" "!"
 *   condicional::= "si" expresion "entonces" bloque
 *                  {"sino_si" expresion "entonces" bloque}
 *                  ["sino" bloque] "fin_si"
 *   bucle      ::= "mientras" expresion "hacer" bloque "fin_mientras"
 *   plan       ::= "plan_elfo" bloque "fin_plan_elfo"
 *
 * No depende de three.js ni del DOM.
 */

function parserError(token, message) {
  return new Error(`Línea ${token ? token.l : 'final'}: ${message}`);
}

const READING_WORDS = new Set([
  'leer_altitud',
  'leer_bateria',
  'distancia_obstaculo',
  'leer_x',
  'leer_y',
]);

const NO_PAREN_COMMANDS = new Set(['armar_motores', 'aterrizar_seguro', 'cancelar_navidad']);

/**
 * Convierte una lista de tokens NOEL en un AST.
 *
 * @param {Array<{ k: string, v: any, u?: string, l: number }>} tokens
 * @returns {{ t: 'prog', name: string, body: Array<object>, ln: number, endLn: number }}
 */
export function parse(tokens) {
  let index = 0;

  const peek = () => tokens[index];
  const advance = () => tokens[index++];
  const atEnd = () => index >= tokens.length;

  const isRes = (token, value) => token && token.k === 'res' && token.v === value;
  const checkRes = (value) => isRes(peek(), value);
  const checkKind = (kind) => peek() && peek().k === kind;
  const checkDelim = (value) => peek() && peek().k === 'delim' && peek().v === value;
  const checkFin = () => peek() && peek().k === 'fin_sent';

  const expectRes = (value) => {
    if (!checkRes(value)) {
      throw parserError(peek(), `se esperaba '${value}'`);
    }
    return advance();
  };

  const expectKind = (kind, label = kind) => {
    if (!checkKind(kind)) {
      throw parserError(peek(), `se esperaba ${label}`);
    }
    return advance();
  };

  const expectDelim = (value) => {
    if (!checkDelim(value)) {
      throw parserError(peek(), `se esperaba '${value}'`);
    }
    return advance();
  };

  const expectFin = () => {
    if (!checkFin()) {
      throw parserError(peek(), "se esperaba '!'");
    }
    return advance();
  };

  const expectAsigna = () => {
    if (!(peek() && peek().k === 'asigna')) {
      throw parserError(peek(), "se esperaba ':='");
    }
    return advance();
  };

  const parseBlock = (endReserved) => {
    const statements = [];
    while (!atEnd()) {
      const token = peek();
      if (token.k === 'res' && endReserved.has(token.v)) {
        break;
      }
      statements.push(parseStatement());
    }
    return statements;
  };

  function parseStatement() {
    const token = peek();

    if (!token) {
      throw parserError(null, 'sentencia incompleta');
    }

    if (token.k === 'res') {
      switch (token.v) {
        case 'carta':
          return parseCarta();
        case 'chimenea':
          return parseChimenea();
        case 'regalo':
          return parseRegalo();
        case 'ventisca':
          return parseVentisca();
        case 'si':
          return parseSi();
        case 'mientras':
          return parseMientras();
        case 'plan_elfo':
          return parsePlan();
        case 'armar_motores':
        case 'aterrizar_seguro':
        case 'cancelar_navidad':
        case 'despegar':
        case 'mover_a':
        case 'activar_retorno_base':
        case 'liberar_carga':
        case 'lista_santa':
        case 'descansar':
          return parseCommand();
        default:
          throw parserError(token, `no se esperaba '${token.v}'`);
      }
    }

    if (token.k === 'id' || token.k === 'umbral') {
      return parseAssignment();
    }

    throw parserError(token, `no se esperaba '${token.v}'`);
  }

  function parseTarget() {
    const token = peek();
    if (token && token.k === 'id') {
      advance();
      return { kind: 'id', n: token.v };
    }
    if (token && token.k === 'umbral') {
      advance();
      return { kind: 'umbral', n: token.v };
    }
    throw parserError(token, 'se esperaba un identificador o un umbral');
  }

  function parseCarta() {
    const start = expectRes('carta');
    const target = parseTarget();
    expectAsigna();
    const e = parseExpression();
    expectFin();
    return { t: 'carta', target, e, ln: start.l };
  }

  function parseChimenea() {
    const start = expectRes('chimenea');
    const name = expectKind('chimenea', 'un waypoint (&nombre)');
    expectAsigna();
    expectDelim('(');
    const x = parseExpression();
    expectDelim(',');
    const y = parseExpression();
    expectDelim(',');
    const z = parseExpression();
    expectDelim(')');
    expectFin();
    return { t: 'chimenea', n: name.v, x, y, z, ln: start.l };
  }

  function parseRegalo() {
    const start = expectRes('regalo');
    const text = expectKind('cadena', 'un texto entre comillas');
    let weight = null;
    if (checkDelim(',')) {
      advance();
      weight = parseExpression();
    }
    expectFin();
    return { t: 'regalo', text: text.v, weight, ln: start.l };
  }

  function parseVentisca() {
    const start = expectRes('ventisca');
    expectAsigna();
    const e = parseExpression();
    expectFin();
    return { t: 'ventisca', e, ln: start.l };
  }

  function parseAssignment() {
    const token = advance();
    const target = {
      kind: token.k === 'umbral' ? 'umbral' : 'id',
      n: token.v,
    };
    expectAsigna();
    const e = parseExpression();
    expectFin();
    return { t: 'asig', target, e, ln: token.l };
  }

  function parseCommand() {
    const token = advance();
    const name = token.v;
    const ln = token.l;

    if (NO_PAREN_COMMANDS.has(name)) {
      expectFin();
      return { t: 'cmd', n: name, a: [], ln };
    }

    if (name === 'despegar') {
      expectDelim('(');
      const arg = parseExpression();
      expectDelim(')');
      expectFin();
      return { t: 'cmd', n: name, a: [arg], ln };
    }

    if (name === 'mover_a') {
      expectDelim('(');
      const args = [parseExpression()];
      while (checkDelim(',')) {
        advance();
        args.push(parseExpression());
      }
      expectDelim(')');
      expectFin();
      return { t: 'cmd', n: name, a: args, ln };
    }

    if (name === 'activar_retorno_base' || name === 'liberar_carga') {
      expectDelim('(');
      expectDelim(')');
      expectFin();
      return { t: 'cmd', n: name, a: [], ln };
    }

    if (name === 'lista_santa') {
      expectDelim('(');
      const text = expectKind('cadena', 'un texto entre comillas');
      const args = [{ t: 'cadena', v: text.v, ln: text.l }];
      if (checkDelim(',')) {
        advance();
        args.push(parseExpression());
      }
      expectDelim(')');
      expectFin();
      return { t: 'cmd', n: name, a: args, ln };
    }

    if (name === 'descansar') {
      expectDelim('(');
      const arg = parseExpression();
      expectDelim(')');
      expectFin();
      return { t: 'cmd', n: name, a: [arg], ln };
    }

    throw parserError(token, `comando desconocido '${name}'`);
  }

  function parseSi() {
    const start = expectRes('si');
    const branches = [];
    let otherwise = null;

    let condition = parseExpression();
    expectRes('entonces');
    branches.push({
      c: condition,
      b: parseBlock(new Set(['sino_si', 'sino', 'fin_si'])),
    });

    while (checkRes('sino_si')) {
      advance();
      condition = parseExpression();
      expectRes('entonces');
      branches.push({
        c: condition,
        b: parseBlock(new Set(['sino_si', 'sino', 'fin_si'])),
      });
    }

    if (checkRes('sino')) {
      advance();
      otherwise = parseBlock(new Set(['fin_si']));
    }

    expectRes('fin_si');
    return { t: 'si', br: branches, el: otherwise, ln: start.l };
  }

  function parseMientras() {
    const start = expectRes('mientras');
    const condition = parseExpression();
    expectRes('hacer');
    const body = parseBlock(new Set(['fin_mientras']));
    expectRes('fin_mientras');
    return { t: 'mientras', c: condition, b: body, ln: start.l };
  }

  function parsePlan() {
    const start = expectRes('plan_elfo');
    const body = parseBlock(new Set(['fin_plan_elfo']));
    expectRes('fin_plan_elfo');
    return { t: 'plan', b: body, ln: start.l };
  }

  function parseExpression() {
    return parseOr();
  }

  function parseOr() {
    let left = parseAnd();
    while (peek() && peek().k === 'op_log' && peek().v === 'o') {
      advance();
      left = { t: 'bin', o: 'o', l: left, r: parseAnd() };
    }
    return left;
  }

  function parseAnd() {
    let left = parseNot();
    while (peek() && peek().k === 'op_log' && peek().v === 'y') {
      advance();
      left = { t: 'bin', o: 'y', l: left, r: parseNot() };
    }
    return left;
  }

  function parseNot() {
    if (peek() && peek().k === 'op_log' && peek().v === 'no') {
      const token = advance();
      return { t: 'un', o: 'no', e: parseNot(), ln: token.l };
    }
    return parseComparison();
  }

  function parseComparison() {
    const left = parseArithmeticExpr();
    if (peek() && peek().k === 'op_rel') {
      const operator = advance();
      const right = parseArithmeticExpr();
      if (peek() && peek().k === 'op_rel') {
        throw parserError(peek(), 'la comparación no es asociativa');
      }
      return { t: 'bin', o: operator.v, l: left, r: right, ln: operator.l };
    }
    return left;
  }

  function parseArithmeticExpr() {
    let left = parseTerm();
    while (peek() && peek().k === 'op_arit' && (peek().v === '+' || peek().v === '-')) {
      const operator = advance();
      left = { t: 'bin', o: operator.v, l: left, r: parseTerm(), ln: operator.l };
    }
    return left;
  }

  function parseTerm() {
    let left = parseFactor();
    while (peek() && peek().k === 'op_arit' && (peek().v === '*' || peek().v === '/')) {
      const operator = advance();
      left = { t: 'bin', o: operator.v, l: left, r: parseFactor(), ln: operator.l };
    }
    return left;
  }

  function parseFactor() {
    if (peek() && peek().k === 'op_arit' && peek().v === '-') {
      const token = advance();
      return { t: 'un', o: '-', e: parseFactor(), ln: token.l };
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const token = peek();
    if (!token) {
      throw parserError(null, 'expresión incompleta');
    }

    if (token.k === 'num_ent') {
      advance();
      return { t: 'num', v: token.v, kind: 'entero', ln: token.l };
    }
    if (token.k === 'num_dec') {
      advance();
      return { t: 'num', v: token.v, kind: 'decimal', ln: token.l };
    }
    if (token.k === 'mag') {
      advance();
      return { t: 'mag', v: token.v, u: token.u, ln: token.l };
    }
    if (token.k === 'cadena') {
      advance();
      return { t: 'cadena', v: token.v, ln: token.l };
    }
    if (token.k === 'booleano') {
      advance();
      return { t: 'bool', v: token.v, ln: token.l };
    }
    if (token.k === 'id') {
      advance();
      return { t: 'var', kind: 'id', n: token.v, ln: token.l };
    }
    if (token.k === 'umbral') {
      advance();
      return { t: 'var', kind: 'umbral', n: token.v, ln: token.l };
    }
    if (token.k === 'chimenea') {
      advance();
      return { t: 'chim', n: token.v, ln: token.l };
    }
    if (token.k === 'res') {
      if (token.v === 'polo_norte') {
        advance();
        return { t: 'polo', ln: token.l };
      }
      if (token.v === 'ventisca') {
        advance();
        return { t: 'ventisca', ln: token.l };
      }
      if (READING_WORDS.has(token.v)) {
        advance();
        expectDelim('(');
        expectDelim(')');
        return { t: 'lectura', n: token.v, ln: token.l };
      }
    }
    if (token.k === 'delim' && token.v === '(') {
      advance();
      const expression = parseExpression();
      expectDelim(')');
      return expression;
    }

    throw parserError(token, `no se esperaba '${token.v}'`);
  }

  const start = expectRes('navidad');
  const name = expectKind('ruta', 'el nombre de la misión (RUTA)');
  expectFin();
  const body = parseBlock(new Set(['fin_navidad']));
  const close = expectRes('fin_navidad');

  if (!atEnd()) {
    throw parserError(peek(), `token inesperado '${peek().v}'`);
  }

  return { t: 'prog', name: name.v, body, ln: start.l, endLn: close.l };
}
