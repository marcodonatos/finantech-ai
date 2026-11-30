
import app from "./app";

const PORT = Number(process.env.PORT) || 3001;

app.listen(PORT, () => {
  console.log(
    `🚀 FinanTech AI API rodando em http://localhost:${PORT}`
  );
});
