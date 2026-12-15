// Entry point: starts the HTTP server.
import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";

const server = app.listen(env.port, () => {
  console.log(`API ready on http://localhost:${env.port}`);
});

// Render stops the server with SIGTERM: close the database pool cleanly.
async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
