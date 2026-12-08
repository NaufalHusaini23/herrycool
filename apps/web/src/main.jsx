import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./lib/auth.jsx";
import { ToastProvider } from "./lib/toast.jsx";
import { BASE } from "./api.js";
import "./index.css";

// Widget chatbot dimuat dari BACKEND (bukan langsung dari FastAPI), dan chat dikirim lewat backend juga.
const widget = document.createElement("script");
widget.src = `${BASE}/api/v1/chatbot-widget.js`;
widget.dataset.apiBase = BASE;
widget.dataset.chatPath = "/api/v1/chat";
widget.dataset.warmupUrl = `${BASE}/api/v1/health`;
widget.dataset.color = "#0D2B3A";
widget.defer = true;
document.body.appendChild(widget);

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
