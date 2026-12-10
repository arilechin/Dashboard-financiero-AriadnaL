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

## Nombre: Período coherente con los datos

### Alcance

Encabezados, filtros y otros indicadores de período del dashboard en `frontend/src/`.

### Justificación

En `frontend/src/App.tsx` se muestra actualmente `<DashboardHeader period="2024 - Full Year" />`, mientras `generate_mock_movements` en `backend/app/routes.py` asigna fechas en función de `date.today()`. El texto fijo puede describir un período distinto del utilizado para los KPIs.

### Guía

- Al implementar o modificar indicadores de período, deriva el texto del rango o filtro realmente aplicado a los mismos movimientos usados por los KPIs y gráficas; no presentes un año fijo como período completo sin comprobarlo.
- Para carga, error o ausencia de movimientos, no inventes un rango; presenta un estado apropiado. Conserva la interpretación de fechas de calendario sin desplazamientos por zona horaria.
- Prueba datos de distintos años, un rango parcial y una lista vacía. El encabezado fijo citado es un riesgo existente, no un ejemplo de comportamiento a replicar.

## Nombre: Validación del JSON de movimientos

### Alcance

Respuestas HTTP consumidas por el frontend, especialmente `GET /api/metrics`.

### Justificación

`fetchFinancialData` en `frontend/src/App.tsx` comprueba `response.ok`, pero después devuelve `response.json()` como `Promise<FinancialMovement[]>` sin validar su contenido. `frontend/src/lib/financial-types.ts` declara tipos de TypeScript que no validan JSON en ejecución.

### Guía

- Al implementar o modificar esta recepción, trata el JSON como `unknown` y valida en ejecución antes de calcular o renderizar: debe ser un array y cada elemento debe cumplir los campos, tipos y valores permitidos de `FinancialMovement` en `frontend/src/lib/financial-types.ts`, incluida una fecha de calendario válida y un importe numérico finito. Mantén el validador consistente con el modelo de `backend/app/routes.py`.
- Si el JSON es inválido o no se puede interpretar, comunica el error mediante el estado de error del frontend; no lo conviertas silenciosamente en una lista vacía ni confíes solo en una aserción de tipo. Conserva información diagnóstica útil sin registrar datos financieros de la respuesta.
- Prueba una respuesta válida y casos inválidos como JSON malformado, un valor que no sea array, campos ausentes o tipos y literales incorrectos. `return response.json()` en `frontend/src/App.tsx` es el ejemplo actual que requiere esa protección al trabajar en esta recepción.
