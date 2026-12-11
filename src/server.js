const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;

const app = createApp();
app.listen(PORT, () => {
  console.log(`Tasks API escuchando en http://localhost:${PORT}`);
  console.log(`Documentación Swagger en http://localhost:${PORT}/api-docs`);
});
