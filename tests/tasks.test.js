const request = require('supertest');
const { createApp } = require('../src/app');
const { createDatabase } = require('../src/config/database');

let app;

beforeEach(() => {
  // BD nueva en memoria por cada prueba: pruebas aisladas y repetibles
  app = createApp({ db: createDatabase(':memory:') });
});

const createTask = (body) => request(app).post('/api/tasks').send(body);

describe('POST /api/tasks', () => {
  it('crea una tarea y responde 201 con la tarea y el header Location', async () => {
    const res = await createTask({ title: 'Escribir README', description: 'Paso a paso' });

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/tasks/${res.body.id}`);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      title: 'Escribir README',
      description: 'Paso a paso',
      isCompleted: false,
    });
  });

  it('responde 400 si falta title', async () => {
    const res = await createTask({ description: 'sin título' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toContainEqual({ field: 'title', message: 'title es obligatorio' });
  });

  it('responde 400 si title está vacío o solo tiene espacios', async () => {
    const res = await createTask({ title: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0]).toEqual({ field: 'title', message: 'title no puede estar vacío' });
  });

  it('responde 400 si los tipos no son correctos', async () => {
    const res = await createTask({ title: 'ok', isCompleted: 'si' });

    expect(res.status).toBe(400);
    expect(res.body.error.details).toContainEqual({
      field: 'isCompleted',
      message: 'isCompleted debe ser true o false',
    });
  });

  it('responde 400 si el JSON está mal formado', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{"title": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('GET /api/tasks', () => {
  it('lista todas las tareas', async () => {
    await createTask({ title: 'Uno' });
    await createTask({ title: 'Dos' });

    const res = await request(app).get('/api/tasks');

    expect(res.status).toBe(200);
    expect(res.body.map((t) => t.title)).toEqual(['Uno', 'Dos']);
  });
});

describe('GET /api/tasks/:id', () => {
  it('devuelve la tarea si existe', async () => {
    const { body: created } = await createTask({ title: 'Buscarme' });

    const res = await request(app).get(`/api/tasks/${created.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(created);
  });

  it('responde 404 si la tarea no existe', async () => {
    const res = await request(app).get('/api/tasks/999');

    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({ code: 'NOT_FOUND', message: 'No existe una tarea con id 999' });
  });

  it('responde 400 si el id no es un entero positivo', async () => {
    const res = await request(app).get('/api/tasks/abc');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('PUT /api/tasks/:id', () => {
  it('actualiza una tarea existente', async () => {
    const { body: created } = await createTask({ title: 'Original' });

    const res = await request(app)
      .put(`/api/tasks/${created.id}`)
      .send({ title: 'Editada', isCompleted: true });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: created.id, title: 'Editada', isCompleted: true });
  });

  it('responde 404 si la tarea no existe', async () => {
    const res = await request(app).put('/api/tasks/999').send({ title: 'x' });
    expect(res.status).toBe(404);
  });

  it('responde 400 si el body es inválido', async () => {
    const { body: created } = await createTask({ title: 'Original' });
    const res = await request(app).put(`/api/tasks/${created.id}`).send({ title: '' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/tasks/:id', () => {
  it('elimina la tarea y responde 204 sin contenido', async () => {
    const { body: created } = await createTask({ title: 'Borrarme' });

    const res = await request(app).delete(`/api/tasks/${created.id}`);
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});

    const after = await request(app).get(`/api/tasks/${created.id}`);
    expect(after.status).toBe(404);
  });

  it('responde 404 si la tarea no existe', async () => {
    const res = await request(app).delete('/api/tasks/999');
    expect(res.status).toBe(404);
  });
});

describe('Rutas desconocidas', () => {
  it('responde 404 en JSON', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
