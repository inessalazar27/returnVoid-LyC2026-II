/**
 * Analizador léxico del lenguaje NOEL (Especificación, sección 2).
 *
 * Implementa los 16 tokens de la tabla 2.2:
 * PALABRA_RESERVADA, RUTA, IDENT, CHIMENEA, UMBRAL, NUM_ENT, NUM_DEC,
 * MAGNITUD, CADENA, BOOLEANO, OP_REL, OP_LOG, OP_ARIT, ASIGNA, FIN_SENT, DELIM.
 *
 * No depende de three.js ni del DOM.
 */

export const RESERVED = new Set([
  // Primitivas obligatorias (9)
  'armar_motores', 'despegar', 'aterrizar_seguro', 'mover_a', 'leer_altitud',
  'leer_bateria', 'distancia_obstaculo', 'activar_retorno_base', 'liberar_carga',
  // Condicional (5)
  'si', 'entonces', 'sino_si', 'sino', 'fin_si',
  // Iteración (3)
  'mientras', 'hacer', 'fin_mientras',
  // Temáticas (8)
  'navidad', 'fin_navidad', 'regalo', 'polo_norte', 'ventisca', 'plan_elfo',
  'fin_plan_elfo', 'cancelar_navidad',
  // Auxiliares (6)
  'carta', 'chimenea', 'lista_santa', 'descansar', 'leer_x', 'leer_y',
  // Lógicas y booleanas (5)
  'y', 'o', 'no', 'bueno', 'malo',
]);

export const LOGICAL_WORDS = new Set(['y', 'o', 'no']);

export const BOOLEAN_WORDS = new Set(['bueno', 'malo']);

// Unidades ordenadas de más larga a más corta (longest match).
const UNITS = ['cm', 'km', 'kg', 'm', 's', '%'];

const isDigit = (c) => c >= '0' && c <= '9';
const isLetter = (c) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
const isIdentStart = (c) => (c >= 'a' && c <= 'z') || c === '_';
const isIdentPart = (c) => isLetter(c) || isDigit(c) || c === '_';

/**
 * Tokeniza un programa NOEL.
 *
 * Cada token tiene la forma `{ k, v, u?, l }`: tipo, valor, unidad opcional y
 * línea.
 *
 * @param {string} source Código fuente.
 * @returns {Array<{ k: string, v: any, u?: string, l: number }>}
 */
export function lex(source) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const n = source.length;

  const fail = (message) => {
    throw new Error(`Línea ${line}: ${message}`);
  };

  while (i < n) {
    const c = source[i];

    if (c === ' ' || c === '\t' || c === '\r') {
      i++;
      continue;
    }

    if (c === '\n') {
      line++;
      i++;
      continue;
    }

    // Comentarios // y /* ... */ (no anidables)
    if (c === '/') {
      if (source[i + 1] === '/') {
        i += 2;
        while (i < n && source[i] !== '\n') {
          i++;
        }
        continue;
      }
      if (source[i + 1] === '*') {
        i += 2;
        let closed = false;
        while (i < n) {
          if (source[i] === '*' && source[i + 1] === '/') {
            i += 2;
            closed = true;
            break;
          }
          if (source[i] === '\n') {
            line++;
          }
          i++;
        }
        if (!closed) {
          fail('comentario de bloque sin cerrar');
        }
        continue;
      }
      tokens.push({ k: 'op_arit', v: '/', l: line });
      i++;
      continue;
    }

    // Cadenas
    if (c === '"') {
      const startLine = line;
      i++;
      let text = '';
      while (i < n && source[i] !== '"' && source[i] !== '\n') {
        text += source[i];
        i++;
      }
      if (i >= n || source[i] === '\n') {
        fail('cadena sin cerrar');
      }
      i++; // cierre
      tokens.push({ k: 'cadena', v: text, l: startLine });
      continue;
    }

    // Fin de sentencia
    if (c === '!') {
      tokens.push({ k: 'fin_sent', v: '!', l: line });
      i++;
      continue;
    }

    // Asignación :=
    if (c === ':') {
      if (source[i + 1] === '=') {
        tokens.push({ k: 'asigna', v: ':=', l: line });
        i += 2;
        continue;
      }
      fail("símbolo inválido ':'");
    }

    // Operadores relacionales (longest match) y =
    if (c === '<' || c === '>' || c === '=') {
      const two = source.slice(i, i + 2);
      if (two === '<=' || two === '>=' || two === '==' || two === '<>') {
        tokens.push({ k: 'op_rel', v: two, l: line });
        i += 2;
        continue;
      }
      if (c === '=') {
        fail("símbolo inválido '='");
      }
      tokens.push({ k: 'op_rel', v: c, l: line });
      i++;
      continue;
    }

    // Operadores aritméticos
    if (c === '+' || c === '-' || c === '*') {
      tokens.push({ k: 'op_arit', v: c, l: line });
      i++;
      continue;
    }

    // Delimitadores
    if (c === '(' || c === ')' || c === ',') {
      tokens.push({ k: 'delim', v: c, l: line });
      i++;
      continue;
    }

    // Waypoints (&) y umbrales (^)
    if (c === '&' || c === '^') {
      const kind = c === '&' ? 'chimenea' : 'umbral';
      i++;
      if (i >= n || !isIdentStart(source[i])) {
        fail(`se esperaba un nombre tras '${c}'`);
      }
      let name = '';
      while (i < n && isIdentPart(source[i])) {
        name += source[i];
        i++;
      }
      tokens.push({ k: kind, v: name, l: line });
      continue;
    }

    // Números, decimales y magnitudes
    if (isDigit(c)) {
      const startLine = line;
      let numberText = '';
      while (i < n && isDigit(source[i])) {
        numberText += source[i];
        i++;
      }

      let isDecimal = false;
      if (source[i] === '.') {
        if (!isDigit(source[i + 1])) {
          fail('número mal formado');
        }
        isDecimal = true;
        numberText += '.';
        i++;
        while (i < n && isDigit(source[i])) {
          numberText += source[i];
          i++;
        }
      }

      // Unidad opcional, con retroceso de un espacio (sección 2.3).
      const afterNumber = i;
      if (source[i] === ' ') {
        i++;
      }

      let unit = null;
      for (const candidate of UNITS) {
        if (source.startsWith(candidate, i)) {
          const after = source[i + candidate.length];
          if (after === undefined || !(isLetter(after) || isDigit(after) || after === '_')) {
            unit = candidate;
            break;
          }
        }
      }

      if (unit) {
        i += unit.length;
        let value = Number(numberText);
        let normalized = unit;
        if (unit === 'cm') {
          value /= 100;
          normalized = 'm';
        } else if (unit === 'km') {
          value *= 1000;
          normalized = 'm';
        }
        tokens.push({ k: 'mag', v: value, u: normalized, l: startLine });
      } else {
        i = afterNumber;
        tokens.push({ k: isDecimal ? 'num_dec' : 'num_ent', v: Number(numberText), l: startLine });
      }
      continue;
    }

    // Punto suelto: número mal formado (.5)
    if (c === '.') {
      fail('número mal formado');
    }

    // Identificadores, palabras reservadas y rutas
    if (isLetter(c) || c === '_') {
      if (c >= 'A' && c <= 'Z') {
        let name = '';
        while (i < n && (isLetter(source[i]) || isDigit(source[i]))) {
          name += source[i];
          i++;
        }
        tokens.push({ k: 'ruta', v: name, l: line });
        continue;
      }

      let word = '';
      while (i < n && isIdentPart(source[i])) {
        word += source[i];
        i++;
      }

      if (LOGICAL_WORDS.has(word)) {
        tokens.push({ k: 'op_log', v: word, l: line });
      } else if (BOOLEAN_WORDS.has(word)) {
        tokens.push({ k: 'booleano', v: word === 'bueno', l: line });
      } else if (RESERVED.has(word)) {
        tokens.push({ k: 'res', v: word, l: line });
      } else {
        tokens.push({ k: 'id', v: word, l: line });
      }
      continue;
    }

    fail(`carácter inválido '${c}'`);
  }

  return tokens;
}
