# Nombre: Estructura y contrato del frontend

## Alcance

`frontend/src/` y la configuración de Vite y TypeScript del frontend.

## Justificación

`frontend/src/App.tsx` obtiene datos y coordina el dashboard; `frontend/src/lib/financial-utils.ts` calcula métricas y `frontend/src/components/dashboard/` las presenta. Esta separación facilita probar los cálculos sin montar la interfaz.

## Guía específica del proyecto

- Mantén la composición y el estado de carga/error cerca del consumidor, siguiendo `frontend/src/App.tsx`; coloca cálculos reutilizables en `frontend/src/lib/financial-utils.ts` y presentación específica en `frontend/src/components/dashboard/`.
- Usa los tipos de `frontend/src/lib/financial-types.ts` y mantén sincronizados con `backend/app/routes.py` los campos y literales del JSON. El contrato usa `snake_case` (`operation_type`); los resultados internos usan `camelCase` (`profitPercent`).
- Sigue los nombres y estilos del archivo que modificas: componentes en PascalCase como `KPICard`, archivos de dashboard en kebab-case como `kpi-card.tsx`. El repositorio mezcla estilos de comillas y punto y coma; no impongas uno nuevo de forma global.
- Para imports desde `src`, puede usarse `@/`, configurado tanto en `frontend/vite.config.ts` como en `frontend/tsconfig.app.json`. Reutiliza `Card`, `Skeleton` y `cn` de `frontend/src/components/ui/` y `frontend/src/lib/utils.ts` donde encajen.
- Conserva la distinción entre carga, error y datos vacíos. `App.tsx` comprueba `response.ok` y muestra un error, mientras `income-outcome-chart.tsx` muestra un esqueleto y un estado vacío. Evita tratar un fallo como una respuesta válida.
- Al modificar fechas o gráficas, prueba las fronteras de mes y zonas horarias. `computeMonthlyData` en `frontend/src/lib/financial-utils.ts` combina `new Date(create_date)` con getters locales, lo que puede desplazar fechas ISO de solo día al mes anterior; no tomes ese comportamiento como requisito.
- El proxy de desarrollo `/api` apunta a `http://backend:8000` en `frontend/vite.config.ts` y `App.tsx` permite `VITE_API_BASE_URL`. No uses el hostname interno de Compose directamente en el código del navegador.
