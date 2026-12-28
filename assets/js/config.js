/*
 * Configuracion del honeypot para el portafolio Gergash.
 * Reemplaza las URLs de ejemplo por las de tu Worker desplegado.
 */
window.HONEYPOT_CONFIG = {
  workerUrl: "https://gergash-honeypot.gergash.workers.dev",
  adminUrl: "https://gergash-honeypot.gergash.workers.dev/admin",
  policyUrl: "politica-privacidad.html",
  adminLinkSelector: "#hp-admin-link",
  consentVersion: "v2",
  heartbeatMs: 5000,
  storagePrefix: "hp"
};
