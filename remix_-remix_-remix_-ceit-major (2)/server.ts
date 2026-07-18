console.log("Executing server.ts via dynamic import...");
import("./api/index.ts").catch((err) => {
  console.error("Failed to load server:", err);
});
