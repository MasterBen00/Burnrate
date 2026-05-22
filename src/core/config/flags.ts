/**
 * Feature flags. Typed, default-off for anything beyond MVP.
 * Read inside server code; do not toggle through user UI in MVP.
 */
export const flags = {
  // MVP features
  expensesEnabled: true,
  accountsEnabled: true,
  categoriesEnabled: true,
  dashboardEnabled: true,
  exportsMarkdownEnabled: true,
  exportsJsonEnabled: true,

  // Phase 2+
  syncEngineEnabled: false,
  recurringEnabled: false,
  subscriptionsEnabled: false,
  debtsEnabled: false,
  installmentsEnabled: false,
  pdfExportsEnabled: false,
  csvExportsEnabled: false,
  pwaInstallable: false,
  anomalyDetectionEnabled: false,
  behavioralAnalyzersEnabled: false,
  encryptedExportsEnabled: false,
  biometricLockEnabled: false,
} as const;

export type Flags = typeof flags;
export type FlagKey = keyof Flags;

export function isEnabled(key: FlagKey): boolean {
  return flags[key];
}
