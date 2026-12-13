const { parseId } = require('../validators/taskValidator');

/**
 * Capa HTTP: traduce peticiones a llamadas del servicio y decide el código de estado.
 * Los errores se propagan al middleware de errores (Express 5 captura los throw).
 */
function createTaskController(taskService) {
  return {
    list(req, res) {
      res.status(200).json(taskService.list());
    },

    getById(req, res) {
      res.status(200).json(taskService.getById(parseId(req.params.id)));
    },

    create(req, res) {
      const task = taskService.create(req.body);
      res.status(201).location(`/api/tasks/${task.id}`).json(task);
    },

    update(req, res) {
      const id = parseId(req.params.id);
      res.status(200).json(taskService.update(id, req.body));
    },

    remove(req, res) {
      taskService.remove(parseId(req.params.id));
      res.status(204).end();
    },
  };
}

module.exports = { createTaskController };
