import cors from "cors";
import express from "express";
import "./types";
import { stubAuth } from "./middleware/stubAuth";
import { documentRoutes } from "./routes/documents";
import { voiceRoutes } from "./routes/voice";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(stubAuth);

app.use("/api/documents", documentRoutes);
app.use("/api/voice", voiceRoutes);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[bff] Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

const port = process.env.BFF_PORT || 3001;
app.listen(port, () => {
  console.log(`BFF listening on port ${port}`);
});
