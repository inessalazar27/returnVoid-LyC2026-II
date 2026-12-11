/**
 * Intérprete del lenguaje NOEL.
 *
 * Ejecuta el AST de forma perezosa mediante generadores. Las acciones y los
 * sensores se inyectan desde la simulación, de modo que este módulo no
 * depende de three.js ni del DOM.
 */

import { LOOP_LIMIT } from '../config.js';

const OPERATORS = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  '/': (a, b) => a / b,
  '<': (a, b) => a < b,
  '>': (a, b) => a > b,
  '<=': (a, b) => a <= b,
  '>=': (a, b) => a >= b,
  '==': (a, b) => a === b,
  '<>': (a, b) => a !== b,
};

const CANCEL = Symbol('cancelar_navidad');

const keyOf = (target) => (target.kind === 'umbral' ? `^${target.n}` : target.n);

/**
 * Crea una instancia del intérprete.
 *
 * @param {{
 *   actions: Record<string, (...args: unknown[]) => Generator>,
 *   sensors: Record<string, (...args: unknown[]) => unknown>,
 *   onLine?: (line: number) => void,
 * }} api
 */
export function createInterpreter({ actions, sensors, onLine }) {
  let environment = {};
  let waypoints = {};
  let gift = null;
  let currentLine = 0;

  const setCurrentLine = (line) => {
    currentLine = line;
    if (onLine) {
      onLine(line);
    }
  };

  const requireCondition = (condition, message) => {
    if (!condition) {
      throw new Error(`Línea ${currentLine}: ${message}`);
    }
  };

  const evaluate = (expression) => {
    switch (expression.t) {
      case 'num':
      case 'mag':
        return expression.v;
      case 'cadena':
        return expression.v;
      case 'bool':
        return expression.v;
      case 'var': {
        const key = keyOf(expression);
        requireCondition(key in environment, `variable no definida '${key}'`);
        return environment[key];
      }
      case 'chim':
        requireCondition(expression.n in waypoints, `waypoint no declarado '&${expression.n}'`);
        return waypoints[expression.n];
      case 'polo':
        return { x: 0, y: 0, z: 0 };
      case 'ventisca':
        requireCondition('ventisca' in environment, 'ventisca usada sin declarar');
        return environment.ventisca;
      case 'lectura': {
        const sensor = sensors[expression.n];
        requireCondition(sensor, `sensor desconocido '${expression.n}'`);
        return sensor();
      }
      case 'un': {
        const value = evaluate(expression.e);
        return expression.o === 'no' ? !value : -value;
      }
      case 'bin': {
        if (expression.o === 'y' || expression.o === 'o') {
          const left = evaluate(expression.l);
          if (expression.o === 'y') {
            return left && evaluate(expression.r);
          }
          return left || evaluate(expression.r);
        }
        const left = evaluate(expression.l);
        const right = evaluate(expression.r);
        return OPERATORS[expression.o](left, right);
      }
      default:
        return undefined;
    }
  };

  function* runBlock(block) {
    for (const statement of block) {
      yield* executeStatement(statement);
    }
  }

  function* executeStatement(statement) {
    setCurrentLine(statement.ln);

    switch (statement.t) {
      case 'carta':
      case 'asig':
        environment[keyOf(statement.target)] = evaluate(statement.e);
        return;

      case 'ventisca':
        environment.ventisca = evaluate(statement.e);
        return;

      case 'chimenea':
        waypoints[statement.n] = {
          x: evaluate(statement.x),
          y: evaluate(statement.y),
          z: evaluate(statement.z),
        };
        return;

      case 'regalo':
        gift = {
          text: statement.text,
          weight: statement.weight ? evaluate(statement.weight) : null,
        };
        return;

      case 'cmd':
        yield* executeCommand(statement);
        return;

      case 'si':
        for (const branch of statement.br) {
          if (evaluate(branch.c)) {
            yield* runBlock(branch.b);
            return;
          }
        }
        if (statement.el) {
          yield* runBlock(statement.el);
        }
        return;

      case 'mientras': {
        let iterations = 0;
        while (evaluate(statement.c)) {
          yield* runBlock(statement.b);
          setCurrentLine(statement.ln);
          yield;
          requireCondition(++iterations < LOOP_LIMIT, 'bucle infinito');
        }
        return;
      }

      case 'plan':
        yield* runBlock(statement.b);
        return;

      default:
        return;
    }
  }

  function* executeCommand(statement) {
    switch (statement.n) {
      case 'cancelar_navidad':
        throw CANCEL;

      case 'mover_a': {
        const args = statement.a.map(evaluate);
        if (args.length === 1) {
          const point = args[0];
          yield* actions.mover_a(point.x, point.y, point.z);
        } else {
          yield* actions.mover_a(args[0], args[1], args[2]);
        }
        return;
      }

      case 'liberar_carga':
        yield* actions.liberar_carga(gift ? gift.weight : null);
        return;

      case 'lista_santa': {
        const args = statement.a.map(evaluate);
        yield* actions.lista_santa(...args);
        return;
      }

      case 'despegar':
        yield* actions.despegar(evaluate(statement.a[0]));
        return;

      case 'descansar':
        yield* actions.descansar(evaluate(statement.a[0]));
        return;

      default:
        yield* actions[statement.n]();
    }
  }

  return {
    reset() {
      environment = {};
      waypoints = {};
      gift = null;
    },
    run(ast) {
      const body = ast && ast.t === 'prog' ? ast.body : ast;
      const inner = runBlock(body);
      return (function* guarded() {
        try {
          yield* inner;
        } catch (error) {
          if (error !== CANCEL) {
            throw error;
          }
        }
      })();
    },
    getEnv() {
      return environment;
    },
  };
}
