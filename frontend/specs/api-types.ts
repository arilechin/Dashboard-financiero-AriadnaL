/** Valores de operación declarados por la API. */
export type OperationType = "income" | "outcome";

/** Tipos de negocio declarados por la API. */
export type BusinessType = "B2B" | "B2C";

/** Categorías declaradas por la API. */
export type Category =
  | "suppliers"
  | "sales"
  | "operational"
  | "administrative"
  | "others";

/** Respuesta de GET /api/metrics/facets; las listas son globales. */
export interface FacetsResponse {
  /** Tipos de operación disponibles: income y/o outcome. */
  operation_types: OperationType[];
  /** Grupos de negocio disponibles: B2B y/o B2C. */
  business_types: BusinessType[];
  /** Categorías disponibles; no están separadas por grupo. Ver verification.md. */
  categories: Category[];
  /** Fecha mínima disponible, en formato YYYY-MM-DD. */
  min_date: string;
  /** Fecha máxima disponible, en formato YYYY-MM-DD. */
  max_date: string;
}

/** Alerta devuelta por GET /api/metrics/alerts. */
export interface AlertEntry {
  /** Período agrupado: YYYY-MM-DD, YYYY-Www o YYYY-MM según group_by. */
  period: string;
  /** Total de gastos del período, redondeado a dos decimales. */
  outcome_total: number;
  /**
   * Media de gastos de todos los períodos anteriores presentes en el rango,
   * no solo de los tres anteriores que pide el PM. Ver verification.md.
   */
  baseline_average: number;
  /** Incremento respecto a la media como ratio, no porcentaje; se redondea a cuatro decimales. */
  increase_ratio: number;
}

/** Respuesta de GET /api/metrics/alerts. */
export type AlertsResponse = AlertEntry[];

/**
 * Categoría devuelta por GET /api/metrics/categories/top.
 * La respuesta no incluye porcentaje ni total del grupo; ver verification.md.
 */
export interface CategoryEntry {
  /** Categoría agregada, con los valores definidos por Category. */
  category: Category;
  /** Tipo de operación agregado: income u outcome. */
  operation_type: OperationType;
  /** Importe total de la categoría, redondeado a dos decimales; no es un porcentaje. */
  total_amount: number;
}

/** Respuesta de GET /api/metrics/categories/top. */
export type TopCategoriesResponse = CategoryEntry[];
