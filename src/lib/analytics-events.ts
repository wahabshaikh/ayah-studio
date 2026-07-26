/**
 * Event vocabulary shared by the client-only writer (`analytics.ts`) and the
 * pure reducers (`analytics-summary.ts`). Names match the spec's Analytics &
 * instrumentation section exactly.
 */
export type AnalyticsEventName =
  | "first_project_started"
  | "video_export_completed"
  | "first_export_completed"
  | "batch_started"
  | "batch_completed"
  | "batch_item_failed"
  | "brand_kit_created"
  | "brand_kit_reused"
  | "install_prompt_shown"
  | "pwa_installed";

export interface AnalyticsEvent {
  name: AnalyticsEventName;
  at: number;
  /** Scope/language/template metadata, per the spec's event definitions. */
  props?: Record<string, string | number | boolean | undefined>;
}
