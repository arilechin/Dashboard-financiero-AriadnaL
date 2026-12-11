# Contrato de datos para el frontend

Esta carpeta reúne el contrato y las propuestas necesarias para implementar el filtro de fechas, la tabla de alertas y la comparativa B2B/B2C. Las rutas se contrastaron con `/docs` y OpenAPI como se describe en [verification.md](./verification.md); las propuestas de interfaz aún no están implementadas.

## Contenido

| Archivo | Contenido |
|---|---|
| [pm-brief.md](./pm-brief.md) | Pedido original del PM, sin modificar. |
| [verification.md](./verification.md) | Rutas y respuestas verificadas, desajustes, casos borde y dudas. |
| [api-types.ts](./api-types.ts) | Tipos de respuestas de facetas, alertas, categorías y errores 422; filas calculadas y literales. |
| [param-types.ts](./param-types.ts) | Tipos de rango y parámetros de métricas, alertas y categorías. |
| [components.md](./components.md) | Props, estados, cálculos propuestos y decisiones de los componentes. |

Las decisiones de negocio indicadas abajo son **propuestas pendientes de confirmación del PM**, no comportamiento ya aprobado. Para implementar, seguirlas como criterio provisional y mantener visibles los desajustes.

### Convenciones comunes

- Todos los parámetros descritos son de query y opcionales. Al omitir las fechas no se limita ese extremo: son fechas reales de calendario `YYYY-MM-DD`, con extremos inclusivos. Evitar desplazamientos por zona horaria.
- `DateRangeFilter`, de [param-types.ts](./param-types.ts), contiene `start_date` y `end_date`. `MetricsParams` lo extiende con los filtros de `GET /api/metrics`.
- Los tipos de estas specs no definen una respuesta para `GET /api/metrics`: la respuesta es un array de movimientos y el tipo existente del producto es `FinancialMovement[]`, en [financial-types.ts](../src/lib/financial-types.ts). Cada movimiento tiene `create_date`, `amount`, `operation_type`, `category` y `business_type`. No atribuirle un tipo de respuesta inexistente en las specs.
- Validar las respuestas en ejecución; un error HTTP, JSON inválido o datos inválidos se muestra como error, no como una lista vacía. Mostrar estados de carga, error, vacío y datos según [components.md](./components.md).
- Usar rutas relativas `/api` o el prefijo `VITE_API_BASE_URL` existente; el proxy de desarrollo resuelve `/api` hacia el backend.

## Reglas comunes

Estas reglas son **propuestas pendientes de confirmar con el PM**:

- Se puede filtrar solo con `start_date` o solo con `end_date`; el campo vacío se omite de la petición. Al cambiar una fecha, se conserva la otra.
- Un rango válido sin intersección con el historial no se ajusta automáticamente: se muestra el estado vacío, no un error. Si solo queda parcialmente fuera, se conserva y se muestran los datos que coincidan.
- Una fecha o un umbral inválidos permanecen visibles como se escribieron, con un aviso; los datos siguen usando el último valor válido. Un umbral vacío también mantiene el último valor válido.
- Al cambiar rápidamente el rango, se invalidan de inmediato las peticiones del rango anterior y solo se aplica la respuesta de la última petición vigente para cada recurso; las anteriores se ignoran, incluso si llegan después.
- Ante HTTP 422, validar el cuerpo `ValidationErrorResponse` y mostrar los `msg` de sus errores; si el cuerpo es inválido o no contiene mensajes, mostrar error genérico y botón de reintento. Los demás errores muestran mensaje genérico y botón para reintentar.
- Si facets falla o contiene fechas inválidas, mostrar su error, ocultar la referencia y mantener los inputs funcionando. Las alertas necesitan fechas válidas de facets para su intervalo efectivo: mostrar carga mientras se consultan y, si fallan, mostrar error en lugar de calcular con límites inventados.
- Redondear solo para presentación: importes con dos decimales y porcentajes con uno.
- Se asume que los importes de la API son no negativos, incluido cero; importes negativos o números no finitos, como `NaN`, son errores de datos, no resultados vacíos.

## Funcionalidad 1 — Filtro de rango de fechas

El componente `DateRangePicker` recibe y comunica un `DateRangeFilter`; filtra los datos actuales del dashboard.

| Endpoint | Tipo de petición | Tipo de respuesta |
|---|---|---|
| `GET /api/metrics/facets` | Sin parámetros ni tipo de petición declarado. | `FacetsResponse` |
| `GET /api/metrics` | `MetricsParams`; aquí solo se usan las fechas. | `FinancialMovement[]`, tipo existente fuera de las specs. |

`facets` no acepta filtros y devuelve `min_date` y `max_date` globales, que se muestran como referencia aunque cambie el filtro si son válidas. En `metrics`, enviar únicamente las fechas presentes:

| Parámetro | Valores y restricciones |
|---|---|
| `start_date` | Fecha `YYYY-MM-DD` válida, inclusiva; omitida por defecto. |
| `end_date` | Fecha `YYYY-MM-DD` válida, inclusiva; omitida por defecto. |

Con ambos campos vacíos se usa todo el historial; con uno vacío solo se limita el otro extremo. El frontend aplica el rango a la consulta y recalcula los KPIs y gráficas actuales con los movimientos recibidos, sin inventar un rango cuando no hay datos.

**Casos límite:**

- Inicio posterior al fin o fecha inexistente: mostrar aviso, no enviar el rango inválido y conservar el último rango válido.
- Rango válido sin movimientos: mostrar que no hay datos para ese rango; no confundirlo con un error.
- Fallo de `facets`, incluido el posible fallo con un dataset realmente vacío: mostrar error y ocultar la referencia sin inventar fechas; mantener los inputs funcionando.

## Funcionalidad 2 — Tabla de alertas de anomalías

`AlertsTable` comparte el rango del dashboard y permite cambiar el umbral. La tabla propuesta **no consume** `GET /api/metrics/alerts`: la API compara con todos los períodos anteriores, no con los tres meses solicitados.

| Endpoint o dato | Tipo de petición | Tipo de respuesta |
|---|---|---|
| `GET /api/metrics` | `MetricsParams`; aquí solo se usan las fechas. | `FinancialMovement[]`, tipo existente fuera de las specs. |
| `GET /api/metrics/facets` | Sin parámetros; aporta el rango global al cálculo. | `FacetsResponse` |
| Parámetros de la tabla | `AlertsParams` para rango, umbral y agrupación en el estado del cliente. | Filas derivadas `ClientAlertRow[]`, no respuesta de `/alerts`. |

Para `metrics`, enviar `start_date` y `end_date` opcionales con las reglas de la funcionalidad 1, sin filtro de operación para reconocer los meses con movimientos. No enviar `threshold`, `group_by` ni `business_type` a `metrics`: los dos primeros se usan en el cliente y esta vista no filtra por grupo.

| Parámetro de `AlertsParams` | Valores y restricciones |
|---|---|
| `start_date`, `end_date` | Fechas opcionales, reales, inclusivas, `YYYY-MM-DD`; sin límite al omitir cada extremo. |
| `threshold` | Ratio de interfaz entre `0.01` y `1.0`, inclusive; inicial `0.3`. |
| `group_by` | `day`, `week` o `month`; default de API `month`. Esta tabla usa `month`. |
| `business_type` | `B2B` o `B2C`; omitido por defecto. Esta tabla lo omite e incluye ambos grupos. |

Por contraste, `/alerts` acepta `threshold >= 0` sin máximo y devuelve `AlertsResponse`; `AlertEntry.baseline_average` en esa respuesta es la media histórica de la API. Sus parámetros y defaults completos son los de `AlertsParams` de la tabla anterior salvo el límite de `threshold`. No representar esa media como la media móvil de tres meses.

**Cálculo propuesto en frontend:** intersectar el rango aplicado con `min_date`–`max_date`; si no hay intersección no hay meses comparables. Sumar `outcome` por mes de calendario; los meses sin movimientos o sin gastos aportan cero. Solo comparar cuando los tres meses de calendario inmediatamente anteriores están completos dentro del intervalo efectivo y del rango elegido, sin buscar historial anterior al rango. El mes evaluado puede ser parcial: marcar `ClientAlertRow.is_partial` como `true` si no está completo dentro del intervalo efectivo y señalarlo en pantalla. Media = suma de los tres totales / 3; con media positiva, ratio = `(gasto actual - media) / media`. Mostrar el ratio multiplicado por 100 y generar alerta solo si supera estrictamente el umbral. La media de `ClientAlertRow` es distinta de la media histórica de `AlertEntry`.

**Casos límite:**

- Umbral vacío, no numérico o fuera de `0.01`–`1.0`: mostrar lo escrito y un aviso, conservando el último valor válido.
- Menos de tres meses previos completos o media cero: ese mes no aparece como alerta y no se genera porcentaje; la tabla explica que no se pudo comparar, incluso si hay otras filas.
- Sin movimientos o sin alertas: mostrar «No hay alertas para el rango y umbral seleccionados»; un fallo de carga se muestra como error.

## Funcionalidad 3 — Vista comparativa B2B vs B2C

`BusinessComparisonView` reutiliza `DateRangePicker` y presenta una tabla por grupo y un gráfico de ingresos totales.

| Endpoint | Tipo de petición | Tipo de respuesta |
|---|---|---|
| `GET /api/metrics/facets` | Sin parámetros ni tipo de petición declarado. | `FacetsResponse` |
| `GET /api/metrics/categories/top` | `TopCategoriesParams`, una petición por grupo. | `TopCategoriesResponse`, compuesto por `CategoryEntry`. |
| `GET /api/metrics` | `MetricsParams` para fechas y `operation_type`. | `FinancialMovement[]`, tipo existente fuera de las specs. |

Para `categories/top`, enviar `operation_type=income`, `limit=5`, `business_type=B2B` y luego `business_type=B2C`, con las fechas presentes. Para `metrics`, enviar `operation_type=income` y las mismas fechas; separar por `business_type` en el cliente, ya que `metrics` no declara ese filtro.

| Parámetro | Valores y restricciones |
|---|---|
| `start_date`, `end_date` | En `metrics` y `categories/top`: fechas opcionales, reales, inclusivas, `YYYY-MM-DD`; sin límite al omitir cada extremo. |
| `operation_type` | `income` o `outcome` (`OperationType`). En `categories/top` el default es `outcome`, por lo que hay que enviar `income`; en `metrics` se omite por defecto y aquí también se envía `income`. |
| `limit` | Solo `categories/top`: entero de `1` a `20`, inclusive; default `5`; enviar `5`. |
| `business_type` | Solo `categories/top`: `B2B` o `B2C` (`BusinessType`); omitido por defecto. Enviar uno en cada petición. |

`FacetsResponse.categories` es un catálogo global, no una asociación categoría/grupo ni un catálogo filtrado por fecha. Derivar las categorías de ingreso presentes por grupo a partir de los movimientos filtrados. Las filas salen exclusivamente de cada top, incluidas las categorías con importe cero; las categorías fuera del top no aparecen en la tabla. La API no devuelve porcentaje ni total general.

**Cálculo propuesto en frontend:** sumar **todos** los ingresos de cada grupo en el rango, incluidas las categorías fuera del top cinco. Usar esos totales en el gráfico y como denominadores: porcentaje de categoría = `total_amount / total de ingresos del grupo * 100`. Se aceptan diferencias mínimas de redondeo entre la suma del top y el total del grupo; no se corrigen ni se modifican los valores para forzar su coincidencia.

**Casos límite:**

- Menos de cinco categorías: mostrar solo las filas existentes, sin rellenar con categorías ficticias.
- Total de grupo cero: mostrar el porcentaje como no disponible, sin dividir por cero; distinguir movimientos de importe cero de ausencia de movimientos.
- Un grupo sin movimientos de ingreso: mostrar vacío en su tabla. Todo grupo cuyo total sea cero se muestra en el gráfico con barra en cero y etiqueta «Sin ingresos», incluidos los grupos con movimientos de importe cero; si ambos totales son cero, mostrar ambas barras con esa etiqueta.
- Si falla el top de un grupo, mostrar el error solo en esa tabla y el otro grupo con normalidad. El gráfico usa los totales de `metrics`: mostrar error si no están disponibles los dos, no simplemente porque falló un top. Si falla `metrics`, no presentar totales o porcentajes incompletos como válidos.

## Decisiones pendientes del PM

Las seis decisiones propuestas —validación de orden, referencia global de fechas, media móvil de tres meses, mínimo de tres meses previos, denominador de todos los ingresos y menos de cinco filas— están justificadas en la tabla de [Decisiones](./components.md#decisiones). Todas están pendientes de confirmación; también lo están las reglas detalladas de meses sin gastos e historial anterior al rango.

## Comprobación de tipos

Desde la raíz del repositorio, con las dependencias del frontend disponibles:

```bash
cd frontend && npx tsc --noEmit --strict --ignoreConfig specs/api-types.ts specs/param-types.ts
```

En otra terminal, o desde la raíz de nuevo:

```bash
cd frontend && npx tsc --noEmit
```

El primer comando comprueba estrictamente los dos archivos de tipos de specs. El segundo usa el `tsconfig.json` raíz, que tiene `files: []` y referencias a otros proyectos; `tsc --noEmit` no construye esas referencias y no sustituye una comprobación completa de la aplicación.

Si `npx` no funciona en el host, desde la raíz y con la imagen del frontend disponible:

```bash
docker compose run --rm --no-deps frontend npx tsc --noEmit --strict --ignoreConfig specs/api-types.ts specs/param-types.ts
docker compose run --rm --no-deps frontend npx tsc --noEmit
```
