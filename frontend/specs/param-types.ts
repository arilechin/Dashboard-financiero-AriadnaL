import type { BusinessType, Category, OperationType } from "./api-types";

/** Filtros de fecha aceptados por metrics, alerts y categories/top. */
export interface DateRangeFilter {
  /** Inicio inclusivo; fecha válida en formato YYYY-MM-DD. Omitir para no limitar el inicio. */
  start_date?: string;
  /** Fin inclusivo; fecha válida en formato YYYY-MM-DD. Omitir para no limitar el fin. */
  end_date?: string;
}

/** Parámetros de query de GET /api/metrics. */
export interface MetricsParams extends DateRangeFilter {
  /** Categoría opcional; al omitirla incluye todas las categorías. */
  category?: Category;
  /** Operación opcional: income u outcome; al omitirla incluye ambas. */
  operation_type?: OperationType;
}

/** Parámetros de query de GET /api/metrics/alerts. */
export interface AlertsParams extends DateRangeFilter {
  /**
   * Umbral como ratio; por defecto 0.3. La API acepta valores >= 0 sin máximo;
   * el PM pide de 0.01 a 1.0, inclusive. Ver verification.md.
   */
  threshold?: number;
  /** Agrupación: day, week o month; por defecto month. */
  group_by?: "day" | "week" | "month";
  /** Filtro de grupo: B2B o B2C; al omitirlo incluye ambos. */
  business_type?: BusinessType;
}

/** Parámetros de query de GET /api/metrics/categories/top. */
export interface TopCategoriesParams extends DateRangeFilter {
  /** Operación: income u outcome; por defecto outcome. El PM requiere income; ver verification.md. */
  operation_type?: OperationType;
  /** Número máximo de categorías, entero entre 1 y 20 inclusive; por defecto 5. */
  limit?: number;
  /** Filtro de grupo: B2B o B2C; al omitirlo incluye ambos. */
  business_type?: BusinessType;
}
