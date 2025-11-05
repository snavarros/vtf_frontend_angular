export const environment = {
  production: false,
  // Usar rutas relativas para aprovechar el proxy de nginx
  // Nginx redirige /api → http://vtf_backend_dev:8080/api
  // Nginx redirige /docs → http://vtf_backend_dev:8080/docs
  apiUrl: '/api',
  swaggerUrl: '/docs/',
  googleMapsApiKey: '' // Agregar tu API key aquí para desarrollo
};
