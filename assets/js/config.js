/*
 * Configuracion del honeypot para el portafolio Gergash.
 * Reemplaza las URLs de ejemplo por las de tu Worker desplegado.
 */
window.HONEYPOT_CONFIG = {
  workerUrl: "https://REEMPLAZA-TU-WORKER.workers.dev",
  adminUrl: "https://REEMPLAZA-TU-WORKER.workers.dev/admin",
  policyUrl: "politica-privacidad.html",
  adminLinkSelector: "#hp-admin-link",
  consentVersion: "v2",
  heartbeatMs: 5000,
  storagePrefix: "hp"
};
