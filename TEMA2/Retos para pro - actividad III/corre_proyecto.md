# Cómo correr el proyecto · Retos para pro - actividad III

Esta carpeta contiene el simulador **AERO-NOEL** (dron navideño en 3D).

```text
Retos para pro - actividad III/
└─ aero-noel/                       Proyecto refactorizado con Vite (módulos ES)
   ├─ index.html
   ├─ package.json
   ├─ src/                          Código fuente (dsl, sim, render, ui, utils)
   ├─ tests/                        Tests del DSL
   ├─ dist/                         Build ya compilado (opcional)
   └─ original/
      └─ aero_noel_original.html    Versión de un solo archivo (three.js por CDN)
```

---

## Requisitos

- **Node.js 18 o superior** (verificado con v22.16.0).
- **npm** (verificado con 10.9.2).
- Para la versión de un solo archivo: **conexión a internet** (three.js se carga por CDN).

Comprobar versiones:

```powershell
node -v
npm -v
```

---

## Opción 1 — Proyecto Vite (recomendado)

Desde la raíz del repositorio:

```powershell
cd "TEMA2\Retos para pro - actividad III\aero-noel"
npm install
npm run dev
```

Vite mostrará una URL en la consola (normalmente **http://localhost:5173**). Ábrela en el navegador.
Deja la consola abierta mientras usas el simulador; para detenerlo pulsa `Ctrl+C`.

### Otros comandos

```powershell
npm run build      # Compila el proyecto a la carpeta dist/
npm run preview    # Sirve la versión compilada de dist/
npm test           # Ejecuta los tests del DSL (node --test)
```

---

## Opción 2 — HTML único (sin instalar nada)

Abre directamente en el navegador:

```text
TEMA2\Retos para pro - actividad III\aero-noel\original\aero_noel_original.html
```

En PowerShell puedes lanzarlo con:

```powershell
Start-Process "TEMA2\Retos para pro - actividad III\aero-noel\original\aero_noel_original.html"
```

Esta versión es autónoma pero **necesita internet**, porque descarga three.js (r128) desde un CDN.

---

## Solución de problemas

- **`npm : no se reconoce...`** → Node.js no está instalado o no está en el PATH; instálalo desde https://nodejs.org.
- **Falta `node_modules` o error de dependencias** → ejecuta `npm install` dentro de `aero-noel`.
- **El puerto 5173 está ocupado** → usa otro puerto:
  ```powershell
  npm run dev -- --port 5174
  ```
- **La página aparece en blanco** → revisa la consola del navegador (F12) y confirma que estás usando la URL de Vite, no abriendo `index.html` con doble clic (los módulos ES requieren un servidor).
- **La versión HTML único no carga** → verifica tu conexión a internet (CDN de three.js).

---

## Controles del simulador

- **Escenario A / Escenario B** → cargan programas de ejemplo en el editor.
- **▶ Ejecutar** → inicia el programa.
- **■ Detener** → detiene la ejecución.
- **↺ Reiniciar** → reinicia el mundo (dron, casas, regalos).
- **🎥 Cámara** → alterna entre cámara de seguimiento y cámara libre.
- **Ratón sobre el canvas** → arrastrar para orbitar, rueda para zoom.
- **Tecla `L`** → cicla la exposición del tone mapping.
