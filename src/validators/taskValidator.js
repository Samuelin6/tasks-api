const { ValidationError } = require('../errors/AppError');

const ALLOWED_FIELDS = ['title', 'description', 'isCompleted'];
const TITLE_MAX = 200;
const DESCRIPTION_MAX = 1000;

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Valida y normaliza el body de una tarea (POST y PUT).
 * Devuelve { title, description, isCompleted } listo para guardar,
 * o lanza ValidationError con el detalle de cada campo inválido.
 */
function validateTaskInput(body) {
  if (!isPlainObject(body)) {
    throw new ValidationError('El cuerpo de la petición debe ser un objeto JSON');
  }

  const errors = [];

  const unknown = Object.keys(body).filter((k) => !ALLOWED_FIELDS.includes(k));
  unknown.forEach((field) =>
    errors.push({ field, message: `El campo '${field}' no está permitido` }),
  );

  const { title, description, isCompleted } = body;

  if (title === undefined || title === null) {
    errors.push({ field: 'title', message: 'title es obligatorio' });
  } else if (typeof title !== 'string') {
    errors.push({ field: 'title', message: 'title debe ser un texto' });
  } else if (title.trim() === '') {
    errors.push({ field: 'title', message: 'title no puede estar vacío' });
  } else if (title.trim().length > TITLE_MAX) {
    errors.push({ field: 'title', message: `title no puede superar ${TITLE_MAX} caracteres` });
  }

  if (description !== undefined && description !== null) {
    if (typeof description !== 'string') {
      errors.push({ field: 'description', message: 'description debe ser un texto' });
    } else if (description.length > DESCRIPTION_MAX) {
      errors.push({
        field: 'description',
        message: `description no puede superar ${DESCRIPTION_MAX} caracteres`,
      });
    }
  }

  if (isCompleted !== undefined && typeof isCompleted !== 'boolean') {
    errors.push({ field: 'isCompleted', message: 'isCompleted debe ser true o false' });
  }

  if (errors.length > 0) {
    throw new ValidationError('El cuerpo de la petición no es válido', errors);
  }

  return {
    title: title.trim(),
    description: description ?? null,
    isCompleted: isCompleted ?? false,
  };
}

/** Valida que el id de la ruta sea un entero positivo. */
function parseId(raw) {
  const id = Number(raw);
  if (!/^\d+$/.test(String(raw)) || !Number.isSafeInteger(id) || id < 1) {
    throw new ValidationError('El id debe ser un número entero positivo', [
      { field: 'id', message: `'${raw}' no es un id válido` },
    ]);
  }
  return id;
}

module.exports = { validateTaskInput, parseId };
