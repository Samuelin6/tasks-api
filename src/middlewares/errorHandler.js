const { AppError } = require('../errors/AppError');

/** 404 para rutas que no existen. */
function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `La ruta ${req.method} ${req.originalUrl} no existe`,
    },
  });
}

/** Convierte cualquier error en una respuesta JSON consistente. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // JSON mal formado enviado por el cliente
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'El cuerpo de la petición no es un JSON válido' },
    });
  }

  if (err instanceof AppError) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.details) body.error.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  if (process.env.NODE_ENV !== 'test') console.error(err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Ocurrió un error inesperado' },
  });
}

module.exports = { notFoundHandler, errorHandler };
