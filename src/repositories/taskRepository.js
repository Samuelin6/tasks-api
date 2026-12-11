/**
 * Capa de acceso a datos: único lugar que conoce SQL y el esquema de la tabla.
 */
function toTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    isCompleted: row.is_completed === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function createTaskRepository(db) {
  const stmts = {
    findAll: db.prepare('SELECT * FROM tasks ORDER BY id'),
    findById: db.prepare('SELECT * FROM tasks WHERE id = ?'),
    insert: db.prepare(`
      INSERT INTO tasks (title, description, is_completed, created_at, updated_at)
      VALUES (@title, @description, @isCompleted, @now, @now)
    `),
    update: db.prepare(`
      UPDATE tasks
         SET title = @title, description = @description,
             is_completed = @isCompleted, updated_at = @now
       WHERE id = @id
    `),
    remove: db.prepare('DELETE FROM tasks WHERE id = ?'),
  };

  return {
    findAll() {
      return stmts.findAll.all().map(toTask);
    },

    findById(id) {
      return toTask(stmts.findById.get(id));
    },

    create({ title, description, isCompleted }) {
      const now = new Date().toISOString();
      const { lastInsertRowid } = stmts.insert.run({
        title,
        description,
        isCompleted: isCompleted ? 1 : 0,
        now,
      });
      return this.findById(Number(lastInsertRowid));
    },

    update(id, { title, description, isCompleted }) {
      const now = new Date().toISOString();
      const { changes } = stmts.update.run({
        id,
        title,
        description,
        isCompleted: isCompleted ? 1 : 0,
        now,
      });
      return changes > 0 ? this.findById(id) : null;
    },

    remove(id) {
      return stmts.remove.run(id).changes > 0;
    },
  };
}

module.exports = { createTaskRepository };
