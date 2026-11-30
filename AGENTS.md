<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Reglas del calendario de Adviento

1. Declara todos los hooks de React (`useState`, `useRef`, `useEffect`, `useMemo`, `useCallback`) en el nivel superior del componente y en el mismo orden en cada render.
2. No coloques retornos condicionales antes del último hook.
3. Coloca `if (loading) return (...)` después de todos los hooks y antes del retorno principal.
4. No introduzcas errores de orden de hooks.
5. Todo el texto visible debe estar en español y codificado correctamente en UTF-8.
6. Los corazones flotantes deben usar `pointer-events-none`, `select-none` y una capa inferior (`z-0`).
7. Mantén el contenido interactivo por encima del fondo.
8. Antes de terminar modificaciones, ejecuta las comprobaciones de TypeScript y compilación.
