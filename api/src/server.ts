import { app } from "./app";
import { env } from "./config/env";

// 127.0.0.1 keeps the API on this computer only, because there is no login yet
app.listen(env.PORT, "127.0.0.1", () => {
  console.log(`API running on http://localhost:${env.PORT}`);
});
