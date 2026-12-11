/**
 * Analizador semántico del lenguaje NOEL (Especificación, sección 5).
 *
 * Comprueba las reglas 1 a 9 y devuelve diagnósticos con número de línea:
 *   { errors: [{ line, message }], warnings: [{ line, message }] }
 *
 * No depende de three.js ni del DOM.
 */

const UNIT_TYPE = {
  m: 'distancia',
  '%': 'porcentaje',
  s: 'tiempo',
  kg: 'peso',
};

const SENSOR_TYPE = {
  leer_altitud: 'distancia',
  leer_bateria: 'porcentaje',
  distancia_obstaculo: 'distancia',
  leer_x: 'distancia',
  leer_y: 'distancia',
};

const DIMENSIONAL = new Set(['entero', 'decimal']);
const QUANTITY = new Set(['distancia', 'porcentaje', 'tiempo', 'peso']);
const NUMERIC = new Set(['entero', 'decimal', 'distancia', 'porcentaje', 'tiempo', 'peso']);

const keyOf = (target) => (target.kind === 'umbral' ? `^${target.n}` : target.n);

/**
 * Valida el AST completo de un programa NOEL.
 *
 * @param {{ t: 'prog', body: Array<object>, endLn: number }} ast
 * @returns {{ errors: Array<{ line: number, message: string }>, warnings: Array<{ line: number, message: string }> }}
 */
export function analyze(ast) {
  const errors = [];
  const warnings = [];

  const env = {
    vars: new Map(),
    chimeneas: new Set(),
    gift: null,
  };

  const addError = (line, message) => errors.push({ line, message });
  const addWarning = (line, message) => warnings.push({ line, message });

  const compatible = (a, b) => {
    if (a === 'desconocido' || b === 'desconocido') {
      return true;
    }
    if (DIMENSIONAL.has(a) && DIMENSIONAL.has(b)) {
      return true;
    }
    return a === b;
  };

  const combineAdd = (a, b, line) => {
    if (a === 'desconocido' || b === 'desconocido') {
      return 'desconocido';
    }
    if (DIMENSIONAL.has(a) && DIMENSIONAL.has(b)) {
      return a === 'decimal' || b === 'decimal' ? 'decimal' : 'entero';
    }
    if (a === b && QUANTITY.has(a)) {
      return a;
    }
    addError(line, `no se pueden sumar '${a}' y '${b}' (regla 1)`);
    return 'desconocido';
  };

  const combineMul = (a, b, operator, line) => {
    if (a === 'desconocido' || b === 'desconocido') {
      return 'desconocido';
    }
    const aDim = DIMENSIONAL.has(a);
    const bDim = DIMENSIONAL.has(b);
    if (aDim && bDim) {
      return a === 'decimal' || b === 'decimal' ? 'decimal' : 'entero';
    }
    if (QUANTITY.has(a) && bDim) {
      return a;
    }
    if (aDim && QUANTITY.has(b)) {
      return b;
    }
    addError(line, `operación '${operator}' no válida entre '${a}' y '${b}'`);
    return 'desconocido';
  };

  function infer(node) {
    switch (node.t) {
      case 'num':
        return node.kind;
      case 'mag': {
        if (node.u === '%' && (node.v < 0 || node.v > 100)) {
          addError(node.ln, `porcentaje fuera de rango (${node.v}) (regla 4)`);
        }
        return UNIT_TYPE[node.u];
      }
      case 'cadena':
        return 'texto';
      case 'bool':
        return 'booleano';
      case 'var': {
        const key = keyOf(node);
        if (!env.vars.has(key)) {
          addError(node.ln, `variable no definida '${node.kind === 'umbral' ? `^${node.n}` : node.n}'`);
          return 'desconocido';
        }
        return env.vars.get(key);
      }
      case 'chim':
        if (!env.chimeneas.has(node.n)) {
          addError(node.ln, `waypoint no declarado '&${node.n}'`);
          return 'desconocido';
        }
        return 'chimenea';
      case 'polo':
        return 'chimenea';
      case 'ventisca':
        if (!env.vars.has('ventisca')) {
          addError(node.ln, 'ventisca usada sin declarar');
          return 'desconocido';
        }
        return env.vars.get('ventisca');
      case 'lectura':
        return SENSOR_TYPE[node.n];
      case 'un': {
        if (node.o === '-') {
          const type = infer(node.e);
          if (!NUMERIC.has(type) && type !== 'desconocido') {
            addError(node.ln, "el operador '-' requiere un número");
          }
          return type;
        }
        const type = infer(node.e);
        if (type !== 'booleano' && type !== 'desconocido') {
          addError(node.ln, "'no' requiere un valor booleano");
        }
        return 'booleano';
      }
      case 'bin': {
        if (node.o === 'y' || node.o === 'o') {
          const left = infer(node.l);
          const right = infer(node.r);
          if (left !== 'booleano' && left !== 'desconocido') {
            addError(node.ln, `'${node.o}' requiere valores booleanos`);
          }
          if (right !== 'booleano' && right !== 'desconocido') {
            addError(node.ln, `'${node.o}' requiere valores booleanos`);
          }
          return 'booleano';
        }
        if (['<', '>', '<=', '>=', '==', '<>'].includes(node.o)) {
          const left = infer(node.l);
          const right = infer(node.r);
          if (!compatible(left, right)) {
            addError(node.ln, `no se pueden comparar '${left}' y '${right}' (regla 1)`);
          }
          if (left === 'chimenea' || right === 'chimenea') {
            addError(node.ln, 'una chimenea no se puede comparar');
          }
          return 'booleano';
        }
        const left = infer(node.l);
        const right = infer(node.r);
        if (node.o === '+' || node.o === '-') {
          return combineAdd(left, right, node.ln);
        }
        return combineMul(left, right, node.o, node.ln);
      }
      default:
        return 'desconocido';
    }
  }

  const requireBoolean = (condition) => {
    const type = infer(condition);
    if (type !== 'booleano' && type !== 'desconocido') {
      addError(condition.ln, 'la condición debe ser booleana (regla 3)');
    }
  };

  const requireDistance = (expression) => {
    const type = infer(expression);
    if (type !== 'distancia' && type !== 'desconocido') {
      addError(expression.ln, `se esperaba una distancia y se obtuvo '${type}'`);
    }
  };

  function analyzeBlock(block, state) {
    let current = state;
    for (let i = 0; i < block.length; i++) {
      if (current.terminated) {
        addWarning(block[i].ln, 'código inalcanzable (regla 8)');
        continue;
      }
      current = analyzeStatement(block[i], current);
      if (current.terminated) {
        for (let j = i + 1; j < block.length; j++) {
          addWarning(block[j].ln, 'código inalcanzable (regla 8)');
        }
        break;
      }
    }
    return current;
  }

  function analyzeStatement(statement, state) {
    const next = { armed: state.armed, terminated: false };

    switch (statement.t) {
      case 'carta': {
        const type = infer(statement.e);
        env.vars.set(keyOf(statement.target), type);
        return next;
      }
      case 'ventisca': {
        const type = infer(statement.e);
        if (type !== 'distancia' && type !== 'desconocido') {
          addError(statement.ln, 'ventisca debe declararse con una distancia');
        }
        env.vars.set('ventisca', 'distancia');
        return next;
      }
      case 'chimenea': {
        requireDistance(statement.x);
        requireDistance(statement.y);
        requireDistance(statement.z);
        env.chimeneas.add(statement.n);
        return next;
      }
      case 'regalo': {
        if (statement.weight) {
          const type = infer(statement.weight);
          if (type !== 'peso' && type !== 'desconocido') {
            addError(statement.weight.ln, 'el peso del regalo debe estar en kg (regla 9)');
          }
          let positive = true;
          if (statement.weight.t === 'mag') {
            positive = statement.weight.v > 0;
            if (!positive) {
              addError(statement.weight.ln, 'el peso del regalo debe ser mayor que 0 kg (regla 9)');
            }
          }
          env.gift = { type, positive };
        } else {
          env.gift = { type: null, positive: false };
        }
        return next;
      }
      case 'asig': {
        const type = infer(statement.e);
        env.vars.set(keyOf(statement.target), type);
        return next;
      }
      case 'cmd': {
        switch (statement.n) {
          case 'armar_motores':
            next.armed = true;
            return next;
          case 'aterrizar_seguro':
            next.armed = false;
            return next;
          case 'cancelar_navidad':
            if (state.armed) {
              addWarning(statement.ln, 'motores posiblemente armados (regla 6)');
            }
            next.armed = state.armed;
            next.terminated = true;
            return next;
          case 'despegar': {
            if (!state.armed) {
              addError(statement.ln, 'despegar exige armar_motores antes (regla 5)');
            }
            if (statement.a.length !== 1) {
              addError(statement.ln, 'despegar requiere 1 argumento');
            } else {
              requireDistance(statement.a[0]);
            }
            return next;
          }
          case 'mover_a': {
            if (!state.armed) {
              addError(statement.ln, 'mover_a exige armar_motores antes (regla 5)');
            }
            if (statement.a.length === 1) {
              const type = infer(statement.a[0]);
              if (type !== 'chimenea' && type !== 'desconocido') {
                addError(statement.a[0].ln, 'mover_a con un argumento exige una chimenea (regla 7)');
              }
            } else if (statement.a.length === 3) {
              statement.a.forEach(requireDistance);
            } else {
              addError(statement.ln, 'mover_a requiere 1 chimenea o 3 distancias');
            }
            return next;
          }
          case 'activar_retorno_base':
          case 'liberar_carga': {
            if (statement.n === 'liberar_carga') {
              if (!env.gift) {
                addError(statement.ln, 'liberar_carga exige un regalo declarado antes (regla 9)');
              } else if (env.gift.type !== 'peso' && env.gift.type !== 'desconocido') {
                addError(statement.ln, 'el regalo debe declarar un peso en kg (regla 9)');
              } else if (env.gift.positive === false) {
                addError(statement.ln, 'el peso del regalo debe ser mayor que 0 kg (regla 9)');
              }
            }
            return next;
          }
          case 'lista_santa': {
            statement.a.forEach((arg, i) => {
              const type = infer(arg);
              if (i === 0 && type !== 'texto' && type !== 'desconocido') {
                addError(arg.ln, 'lista_santa requiere un texto como primer argumento');
              }
            });
            return next;
          }
          case 'descansar': {
            const type = infer(statement.a[0]);
            if (type !== 'tiempo' && type !== 'desconocido') {
              addError(statement.a[0].ln, 'descansar requiere un tiempo en s');
            }
            return next;
          }
          default:
            return next;
        }
      }
      case 'si': {
        const fallThrough = [];
        for (const branch of statement.br) {
          requireBoolean(branch.c);
          fallThrough.push(analyzeBlock(branch.b, { armed: state.armed, terminated: false }));
        }
        if (statement.el) {
          fallThrough.push(analyzeBlock(statement.el, { armed: state.armed, terminated: false }));
        } else {
          fallThrough.push({ armed: state.armed, terminated: false });
        }
        const alive = fallThrough.filter((branch) => !branch.terminated);
        if (alive.length === 0) {
          next.terminated = true;
          next.armed = false;
        } else {
          next.armed = alive.some((branch) => branch.armed);
        }
        return next;
      }
      case 'mientras': {
        requireBoolean(statement.c);
        const body = analyzeBlock(statement.b, { armed: state.armed, terminated: false });
        next.armed = state.armed || body.armed;
        return next;
      }
      case 'plan': {
        return analyzeBlock(statement.b, state);
      }
      default:
        return next;
    }
  }

  const finalState = analyzeBlock(ast.body, { armed: false, terminated: false });
  if (!finalState.terminated && finalState.armed) {
    addWarning(ast.endLn, 'motores posiblemente armados (regla 6)');
  }

  return { errors, warnings };
}
