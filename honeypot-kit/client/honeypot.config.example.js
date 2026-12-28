/*
 * Plantilla de configuracion del honeypot-kit.
 * Copia este archivo como honeypot.config.js y ajusta los valores.
 * Se carga ANTES de honeypot.js.
 */
window.HONEYPOT_CONFIG = {
  workerUrl: "https://TU-WORKER.workers.dev",
  adminUrl: "https://TU-WORKER.workers.dev/admin",

  // Personalizacion del sitio
  policyUrl: "politica-privacidad.html",
  storagePrefix: "hp",
  consentVersion: "v1",

  // Enlace oculto al panel: selector de un elemento existente...
  adminLinkSelector: "#hp-admin-link",
  // ...o true para inyectar un enlace invisible en la esquina inferior derecha.
  adminLinkAuto: false,

  // Texto del banner (HTML permitido: solo configuracion propia).
  // bannerText: "Usamos cookies ... ",
  acceptLabel: "Aceptar",

  // Sensor: frecuencia del heartbeat en milisegundos (visible).
  heartbeatMs: 5000,

  // Interruptores por funcionalidad (true por defecto).
  features: {
    analytics: true,
    banner: true,
    geolocation: true,
    fingerprint: true,
    sensor: true,
    honeypots: true,
    probe: true
  }
};
