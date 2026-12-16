// Server entry point: starts the Express app on the configured PORT.
// Handles graceful shutdown so database connections close cleanly.

import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";

const server = app.listen(env.PORT, () => {
    console.log(`Synlon Tech API running on http://localhost:${env.PORT}`);
});

async function shutdown(signal: string): Promise<void> {
    console.log(`${signal} received. Closing server...`);
    server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
    });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));