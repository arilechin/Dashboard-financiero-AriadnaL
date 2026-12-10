# Contexto de producto

## Visión observada

El proyecto se presenta como un dashboard de métricas financieras en [README.es.md](../README.es.md). La interfaz de [App.tsx](../frontend/src/App.tsx) muestra una vista general de ingresos, gastos y rentabilidad; el repositorio no describe aquí requisitos de negocio adicionales ni usuarios específicos.

## Funcionalidad del dashboard

- Consulta los movimientos de `GET /api/metrics` y calcula en el cliente los ingresos y gastos totales, la ganancia y el margen de ganancia ([App.tsx](../frontend/src/App.tsx), [financial-utils.ts](../frontend/src/lib/financial-utils.ts), [kpi-row.tsx](../frontend/src/components/dashboard/kpi-row.tsx)).
- Muestra gráficas mensuales de ingresos frente a gastos y de margen de ganancia ([income-outcome-chart.tsx](../frontend/src/components/dashboard/income-outcome-chart.tsx), [profit-percent-chart.tsx](../frontend/src/components/dashboard/profit-percent-chart.tsx)).
- Presenta estados de carga y un mensaje cuando falla la solicitud ([App.tsx](../frontend/src/App.tsx), [kpi-card.tsx](../frontend/src/components/dashboard/kpi-card.tsx)).

La API también implementa filtros y rutas de facetas, resúmenes, categorías principales, comparaciones, alertas y movimientos B2B/B2C en [routes.py](../backend/app/routes.py). El dashboard actual solo solicita `/api/metrics`; no se observan controles de interfaz para esas rutas adicionales en [App.tsx](../frontend/src/App.tsx).

## Alcance actual de los datos

Los movimientos son simulados: [routes.py](../backend/app/routes.py) genera 360 registros por petición de métricas con semilla `42` y fechas relativas al mes actual; no se trata de datos financieros persistidos. El encabezado de [App.tsx](../frontend/src/App.tsx) muestra el texto fijo `2024 - Full Year`, que puede no coincidir con las fechas generadas.

Estas funcionalidades están descritas a partir del código; el estado de las verificaciones ejecutadas se recoge en [progress.md](./progress.md).
