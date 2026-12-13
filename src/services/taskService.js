const { NotFoundError } = require('../errors/AppError');
const { validateTaskInput } = require('../validators/taskValidator');

/**
 * Lógica de negocio: valida la entrada, aplica reglas y decide los errores de dominio.
 * No conoce Express ni SQL.
 */
function createTaskService(taskRepository) {
  const notFound = (id) => new NotFoundError(`No existe una tarea con id ${id}`);

  return {
    list() {
      return taskRepository.findAll();
    },

    getById(id) {
      const task = taskRepository.findById(id);
      if (!task) throw notFound(id);
      return task;
    },

    create(body) {
      const data = validateTaskInput(body);
      return taskRepository.create(data);
    },

    update(id, body) {
      const data = validateTaskInput(body);
      const updated = taskRepository.update(id, data);
      if (!updated) throw notFound(id);
      return updated;
    },

    remove(id) {
      if (!taskRepository.remove(id)) throw notFound(id);
    },
  };
}

module.exports = { createTaskService };
