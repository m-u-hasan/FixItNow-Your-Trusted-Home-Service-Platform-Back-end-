import { Router } from "express";
import { auth } from "../../middlewares/auth";
import { createPayment } from "./payment.controller";

const router = Router();

router.post("/create", auth("CUSTOMER"), createPayment);

export const paymentRouter = router;