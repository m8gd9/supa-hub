// Runtime configuration. Every value can be overridden with an environment variable.
function list(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
export const config = {
  ports: {
    home: Number(process.env.HOME_PORT) || 3191,
    cobalt: Number(process.env.COBALT_PORT) || 3192,
    status: Number(process.env.STATUS_PORT) || 3193,
    media: Number(process.env.MEDIA_PORT) || 3195,
    gateway: Number(process.env.GATEWAY_PORT) || 3196,
  },
  cobaltApiUrl: (process.env.COBALT_API_URL || 'http://127.0.0.1:9000').replace(/\/$/, ''),
  cobaltPublicOrigin: process.env.COBALT_PUBLIC_ORIGIN || 'https://cobalt.supa.dog',
  cobaltGatewayHost: process.env.COBALT_GATEWAY_HOST || 'cobalt.supa.dog',
  bindHost: process.env.BIND_HOST || '127.0.0.1',
  // JSON array: [{"host":"music.supa.dog","url":"https://music.supa.dog/health","mode":"health"}]
  // mode: "health" expects {"ok":true}; "http" only checks 2xx/3xx. Empty by default.
  statusTargets: list(process.env.STATUS_TARGETS),
};
