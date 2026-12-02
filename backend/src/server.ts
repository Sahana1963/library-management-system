import { createApp } from './app';
import { openDatabase } from './db/database';

const database = openDatabase();
const app = createApp(database);
const port = Number(process.env.PORT ?? 3001);
const server = app.listen(port, () => {
  console.log(`Library API listening on http://localhost:${port}`);
});

function closeServer(): void {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}

process.on('SIGINT', closeServer);
process.on('SIGTERM', closeServer);
