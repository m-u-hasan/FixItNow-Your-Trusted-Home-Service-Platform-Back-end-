import { Router } from "express";
import { auth } from "../../middlewares/auth";
import { createPayment, getPaymentHistory, getPaymentById } from "./payment.controller";

const router = Router();

router.post("/create", auth("CUSTOMER"), createPayment);

// Payment history endpoints
router.get("/", auth(), getPaymentHistory);
router.get("/:id", auth(), getPaymentById);

export const paymentRouter = router;
export { paymentWebhookHandler } from "./payment.controller";