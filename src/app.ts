import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application, Request, Response } from "express";
import config from "./config";
import { globalErrorHandler } from "./middlewares/globalErrorHandler";
import { notFound } from "./middlewares/notFound";
import { authRoutes } from "./modules/auth/auth.route";
import { adminRoutes } from "./modules/admin/admin.route";
import { bookingRoutes } from "./modules/booking/booking.route";
import { categoryRoutes } from "./modules/category/category.route";
import { reviewRoutes } from "./modules/review/review.route";
import { serviceRoutes } from "./modules/service/service.route";
import { technicianManageRoutes } from "./modules/technician/technician.manage.route";
import { technicianRoutes } from "./modules/technician/technician.route";
import { userRoutes } from "./modules/user/user.route";
import { paymentRouter, paymentWebhookHandler } from "./modules/payment/payment.route";

const app: Application = express();

app.use(cors({
  origin: config.app_url,
  credentials: true
}));

// Stripe webhook needs raw body - must come before express.json()
app.post("/api/payments/confirm", express.raw({ type: "application/json" }), paymentWebhookHandler);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (req: Request, res: Response) => {
  res.send("Hello from FixItNow server!");
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/technician", technicianManageRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/technicians", technicianRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/payments", paymentRouter);

app.use(notFound);
app.use(globalErrorHandler);

export default app;