const path = require('path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

const { createDatabase } = require('./config/database');
const { createTaskRepository } = require('./repositories/taskRepository');
const { createTaskService } = require('./services/taskService');
const { createTaskController } = require('./controllers/taskController');
const { createTaskRoutes } = require('./routes/taskRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

/**
 * Arma la aplicación inyectando las dependencias capa por capa.
 * Recibir la BD como parámetro permite usar SQLite en memoria en las pruebas.
 */
function createApp({ db = createDatabase() } = {}) {
  const app = express();
  app.use(express.json());

  const repository = createTaskRepository(db);
  const service = createTaskService(repository);
  const controller = createTaskController(service);

  const openapi = YAML.load(path.join(__dirname, '..', 'docs', 'openapi.yaml'));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.get('/api-docs.json', (req, res) => res.json(openapi));

  app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));
  app.use('/api/tasks', createTaskRoutes(controller));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
