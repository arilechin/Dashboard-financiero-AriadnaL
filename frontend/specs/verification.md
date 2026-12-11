# Verificación de la API para las especificaciones del frontend

## Fuentes

- Fecha: 2026-12-11.
- Backend local iniciado con `docker compose up -d --no-build --pull never backend`; `http://localhost:8000/docs` respondió HTTP 200. Se consultó `/openapi.json`, que alimenta la documentación.
- Respuestas y límites contrastados con `curl` contra los cuatro endpoints; los ejemplos son de esa ejecución y los datos simulados dependen de la fecha.
- Código: [rutas, modelos y cálculos del backend](../../backend/app/routes.py), [cliente HTTP](../src/lib/financial-api.ts), [App](../src/App.tsx) y [proxy de Vite](../vite.config.ts).
- Pedido: [pm-brief.md](./pm-brief.md). Este documento no modifica el pedido ni cambia la API.

## Convenciones de las tablas

Todos los parámetros indicados son de query. `null` como default significa que, al omitir el parámetro, el código usa `None` y no aplica ese filtro; OpenAPI lo presenta como opcional y anulable, sin default explícito. Las fechas son strings de calendario `YYYY-MM-DD` y los límites de fecha aplicados por el código son inclusivos.

Valores permitidos:

- `operation_type`: `income` o `outcome`.
- `category`: `suppliers`, `sales`, `operational`, `administrative` u `others`.
- `business_type`: `B2B` o `B2C`.
- `group_by`: `day`, `week` o `month`.

### GET /api/metrics

| Parámetro | Tipo | Opcional | Default | Límites |
|---|---|---|---|---|
| `start_date` | string, fecha | Sí | null | Fecha válida; límite inferior inclusivo |
| `end_date` | string, fecha | Sí | null | Fecha válida; límite superior inclusivo |
| `category` | string | Sí | null | Valores de `category` arriba |
| `operation_type` | string | Sí | null | `income` o `outcome` |

**Respuesta 200:** array de objetos con todos estos campos obligatorios: `create_date` (string, fecha), `amount` (number), `operation_type` (string, valores anteriores), `category` (string, valores anteriores) y `business_type` (string, `B2B` o `B2C`). Ordenados por fecha. Ejemplo abreviado de 360 movimientos:

```json
[
  {"create_date":"2025-12-02","amount":6001.75,"operation_type":"income","category":"sales","business_type":"B2B"},
  {"create_date":"2025-12-03","amount":8996.56,"operation_type":"outcome","category":"others","business_type":"B2B"}
]
```

### GET /api/metrics/facets

| Parámetro | Tipo | Opcional | Default | Límites |
|---|---|---|---|---|
| Ninguno | — | — | — | No declara filtros |

**Respuesta 200:** objeto con todos estos campos obligatorios: `operation_types` (array de `operation_type`), `business_types` (array de `business_type`), `categories` (array de `category`), `min_date` y `max_date` (strings de fecha). Las listas son globales, no agrupadas por tipo de negocio.

```json
{
  "operation_types": ["income", "outcome"],
  "business_types": ["B2B", "B2C"],
  "categories": ["administrative", "operational", "others", "sales", "suppliers"],
  "min_date": "2025-12-02",
  "max_date": "2026-11-27"
}
```

### GET /api/metrics/alerts

| Parámetro | Tipo | Opcional | Default | Límites |
|---|---|---|---|---|
| `threshold` | number | Sí | `0.3` | `>= 0`; sin máximo declarado |
| `group_by` | string | Sí | `month` | `day`, `week` o `month` |
| `start_date` | string, fecha | Sí | null | Fecha válida; límite inferior inclusivo |
| `end_date` | string, fecha | Sí | null | Fecha válida; límite superior inclusivo |
| `business_type` | string | Sí | null | `B2B` o `B2C` |

**Respuesta 200:** array de objetos con campos obligatorios `period` (string), `outcome_total` (number), `baseline_average` (number) e `increase_ratio` (number, ratio, no porcentaje). Ejemplo abreviado de tres alertas:

```json
[
  {"period":"2026-03","outcome_total":88076.9,"baseline_average":59977.58,"increase_ratio":0.4685},
  {"period":"2026-06","outcome_total":80212.01,"baseline_average":60085.17,"increase_ratio":0.335}
]
```

El backend filtra primero, agrupa los movimientos y compara cada período con la media de **todos** los períodos anteriores presentes en el resultado, no con una ventana de tres. No genera alerta para el primer período ni cuando la media anterior es cero; usa `increase_ratio > threshold` (estricto). Redondea totales y media a dos decimales y el ratio a cuatro.

### GET /api/metrics/categories/top

| Parámetro | Tipo | Opcional | Default | Límites |
|---|---|---|---|---|
| `operation_type` | string | Sí | `outcome` | `income` o `outcome` |
| `limit` | integer | Sí | `5` | Entre `1` y `20`, inclusive |
| `start_date` | string, fecha | Sí | null | Fecha válida; límite inferior inclusivo |
| `end_date` | string, fecha | Sí | null | Fecha válida; límite superior inclusivo |
| `business_type` | string | Sí | null | `B2B` o `B2C` |

**Respuesta 200:** array de objetos con campos obligatorios `category` (string, valores anteriores), `operation_type` (string, `income` u `outcome`) y `total_amount` (number). El backend suma por categoría, ordena por total descendente, limita el resultado y redondea el total a dos decimales. No incluye porcentaje ni total general.

Ejemplo real de `?operation_type=income&limit=5`:

```json
[
  {"category":"sales","operation_type":"income","total_amount":1132097.38},
  {"category":"others","operation_type":"income","total_amount":126049.49}
]
```

Solo hay dos categorías de ingreso en estos datos simulados. Al filtrar por grupo, las mismas categorías devuelven respectivamente `557903.97` y `57636.75` para B2B, y `574193.41` y `68412.74` para B2C.

### Errores de validación

OpenAPI documenta HTTP 422 para metrics, alerts y categories/top. El cuerpo es un objeto con `detail` (array de errores); cada error tiene `loc` (array de strings o enteros), `msg` y `type` (strings), y puede incluir `input` y `ctx`. No se debe interpretar un error como una lista vacía. Ejemplo real:

```json
{"detail":[{"type":"greater_than_equal","loc":["query","threshold"],"msg":"Input should be greater than or equal to 0","input":"-0.01","ctx":{"ge":0.0}}]}
```

## Patrón de fetch actual

`fetchFinancialData` usa `fetch` con `${VITE_API_BASE_URL ?? ""}/api/metrics`; por defecto la URL es relativa y Vite proxifica `/api` al backend. Comprueba `response.ok`, interpreta el JSON como `unknown`, valida el array y cada movimiento y lanza `FinancialDataError` ante respuesta HTTP, JSON o datos inválidos. `App` lo llama en `useEffect`, calcula métricas y datos mensuales, registra un diagnóstico sin datos financieros y mantiene estados de carga y error. Es el único `fetch` encontrado en `frontend/src`.

## Desajustes y tratamiento propuesto en la spec

Las siguientes son propuestas para la especificación, no cambios ya implementados. Los puntos que afectan al significado de negocio deben confirmarse antes de implementar.

| Lo que dice el PM | Lo que hace la API | Cómo lo resolvemos en la spec |
|---|---|---|
| El rango filtra los datos del dashboard y de la comparativa. | `metrics`, `alerts` y `categories/top` aceptan ambas fechas; `facets` no acepta filtros y devuelve el rango global. Los extremos de fecha son inclusivos. | Especificar fechas opcionales e inclusivas en las peticiones que las admiten; usar facets como referencia global cuando sus fechas sean válidas y validar el orden del rango en la interfaz. Si facets falla, ocultar la referencia y mantener los inputs operativos. |
| El umbral es un ratio de `0.01` a `1.0`, por defecto `0.3`. | `threshold` admite `0` y valores mayores que `1`; solo exige `>= 0`. | Especificar validación de interfaz entre `0.01` y `1.0`, inclusive, y default `0.3`, sin atribuir esos límites a la API. |
| La alerta compara con la media móvil de los tres períodos anteriores. | `alerts` compara con todos los períodos anteriores del resultado filtrado, incluso si hay menos de tres. | No presentar `AlertEntry.baseline_average` de la API como media móvil de tres. Proponer `ClientAlertRow` calculada con movimientos filtrados de `metrics`, con agrupación mensual y tres meses previos completos; la propuesta usa cero para meses sin gastos y excluye historial anterior al rango, pendiente de confirmación del PM. |
| Se muestra el incremento porcentual. | `increase_ratio` es un ratio decimal, no un porcentaje. | Multiplicar el ratio aplicable por 100 para presentarlo como porcentaje; si se calcula la media móvil en cliente, calcular también el incremento con esa misma media. |
| Cinco categorías principales de ingreso y porcentaje sobre el total del grupo. | `categories/top` devuelve `total_amount` pero no el total del grupo ni el porcentaje; por defecto consulta gastos. El dataset actual solo tiene dos categorías de ingreso. | Pedir `operation_type=income`, `limit=5` y una petición por `business_type`; obtener el denominador de **todos** los ingresos filtrados del grupo, por ejemplo de `metrics` filtrados por `business_type` en cliente, no solo de las cinco categorías. Calcular el porcentaje y contemplar total cero y menos de cinco resultados. |
| Comparar gráficamente el ingreso total de B2B y B2C. | `categories/top` filtra por grupo, pero no devuelve el total de todas las categorías; `metrics` devuelve cada movimiento con su grupo, aunque no acepta `business_type` como filtro declarado. | Proponer sumar todos los movimientos `income` de cada grupo y rango desde `metrics` para el gráfico y los denominadores. |
| Las categorías disponibles para cada grupo proceden de facets. | `facets` devuelve una lista global de categorías, sin relación categoría/grupo ni filtro de fechas o negocio. | Usar facets como catálogo global; proponer derivar las categorías de ingreso presentes por grupo a partir de movimientos filtrados. No afirmar que facets aporta esa asociación. |

## Casos borde observados

1. Un rango futuro sin movimientos devuelve HTTP 200 y `[]` en metrics, alerts y categories/top; mostrar estados vacíos explícitos, no un error. En la comparativa, el gráfico muestra barras a cero etiquetadas «Sin ingresos».
2. `start_date=2027-01-01&end_date=2026-01-01` devuelve HTTP 200 y `[]` en metrics: el backend no valida el orden. La interfaz debe distinguir un rango invertido de un resultado vacío.
3. `start_date=2026-02-30` devuelve HTTP 422; validar fechas reales y comunicar el error.
4. `threshold=-0.01` devuelve HTTP 422; `0` y `1.01` devuelven HTTP 200 aunque estén fuera de los límites pedidos por el PM.
5. `limit=0` y `limit=21` devuelven HTTP 422; el rango aceptado es 1–20.
6. La media histórica de alerts no produce alerta con un solo período o con base cero. Para el porcentaje por categoría, un total de ingresos cero también requiere evitar dividir entre cero.
7. El cálculo de facets accede al primer y último movimiento sin comprobar si la lista está vacía; el generador actual siempre produce 360, pero el comportamiento ante un dataset realmente vacío no está cubierto por esta prueba. Si facets falla o tiene fechas inválidas, ocultar la referencia, comunicar el error y mantener los inputs operativos; las alertas no se calculan sin límites válidos.

## Dudas por funcionalidad

### Funcionalidad 1 — Filtro de fechas
- ¿Qué pasa si alguien elige una fecha de inicio que va después de la fecha de fin? ¿Le mostramos un aviso?
- Las fechas disponibles que se muestran como guía, ¿son siempre las de todo el historial o cambian cuando se filtra?

### Funcionalidad 2 — Alertas
- El PM quiere comparar cada mes con el promedio de los 3 meses anteriores, pero hoy el sistema compara con todos los meses anteriores. ¿Cuál de las dos formas usamos?
- Si al principio del rango todavía no hay 3 meses anteriores, ¿ese mes puede salir como alerta o no?

### Funcionalidad 3 — B2B vs B2C
- Para sacar el porcentaje de cada categoría, ¿lo calculamos sobre todos los ingresos del grupo o solo sobre las 5 categorías principales?
- Hoy solo hay 2 categorías de ingreso. ¿Está bien que la tabla muestre solo 2 filas en vez de 5?