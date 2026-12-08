import express, { type Application } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { configs } from "./app/configs";
import { localeMiddleware, notFound } from "./app/middlewares";
import globalErrorHandler from "./app/middlewares/global-error-handler";
import { allRoutes } from "./app/routes";
import { getCurrentLocale, t } from "./app/locale";
// import dns from "node:dns";

// dns.setServers(["1.1.1.1"]);

// Create an app :

const app: Application = express();

app.use(
   cors({
      origin: [
         "http://localhost:3000",
         "https://mediride-booking-fe.vercel.app",
         ...(process.env.FRONTEND_DOMAIN ? [process.env.FRONTEND_DOMAIN] : []),
      ],
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Accept-Language"],
   }),
);
// Middlewares
app.use(localeMiddleware);
app.use(express.json());
app.use(cookieParser());

// Entry route of the server:
app.get("/", (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   res.json({
      success: true,
      message: t("common.serverRunning", { port: configs?.port ?? "" }, locale),
   });
});

// Health check api:
app.get("/health-check", (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   res.json({
      success: true,
      message: t("common.healthCheckOk", undefined, locale),
   });
});

app.use("/api/v1", allRoutes);

// Not found page:
app.use(notFound);

// Global error handler
app.use(globalErrorHandler);

export default app;
