
import "dotenv/config";
import app from "./app";

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log("====================================");
  console.log("       SecureScope Backend");
  console.log("====================================");
  console.log(`Server running: http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log("====================================");
});
