import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/trading/execute", async (req, res) => {
    const { webhookUrl, trade, lots, accountId, isTest } = req.body;
    console.log(`[DEBUG] Incoming proxy request: ${req.method} /api/trading/execute`);
    
    if (isTest) {
      console.log(`Ping test to: ${webhookUrl}`);
    } else {
      console.log(`Executing trade: ${trade.bias} at ${trade.time} with ${lots} lots`);
    }

    if (!webhookUrl) {
      return res.status(400).json({ success: false, error: "Webhook URL missing" });
    }

    try {
      const payload = isTest ? { action: 'PING' } : {
        symbol: trade.symbol || "XAUUSD",
        action: trade.bias === "LONG" ? "BUY" : "SELL",
        volume: lots || 0.1,
        comment: "IA XAU KIN Signal",
        accountId
      };

      // Set a 12-second timeout for the fetch request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (e) {
        let snippet = responseText.substring(0, 150).replace(/<[^>]*>?/gm, '').trim();
        let hint = "";
        
        if (response.status === 502 || response.status === 504) {
          hint = " (ERROR DE PUENTE: Tu script de MT5 no parece estar ejecutándose localmente o ngrok no puede conectarse a él)";
        } else if (response.status === 404) {
          hint = " (URL NO ENCONTRADA: Verifica que la URL termine en /webhook)";
        } else if (responseText.toLowerCase().includes("ngrok")) {
          hint = " (Parece un error de configuración de ngrok o la URL ha expirado)";
        }
        
        throw new Error(`Error ${response.status}: El puente no respondió correctamente${hint}.`);
      }

      if (!response.ok) {
        throw new Error(data.error || `Error del Puente: Status ${response.status}`);
      }
      
      const isSuccessful = data.success || data.connected;

      res.json({ success: isSuccessful, data });
    } catch (error: any) {
      console.error("Trade execution failed:", error);
      const errorMessage = error.name === 'AbortError' 
        ? "Tiempo de espera agotado: El puente tardó demasiado en responder (Timeout)."
        : error.message;
      res.status(500).json({ success: false, error: errorMessage });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`IA XAU KIN Server running on http://localhost:${PORT}`);
  });
}

startServer();
