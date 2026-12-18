import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { createCheckoutSession } from "./payment.service";
import { stripe } from "../../lib/stripe";
import config from "../../config";
import { prisma } from "../../lib/prisma";

export const createPayment = catchAsync(async (req, res) => {
  const { bookingId } = req.body;
  const customerId = req.user?.id;

  if (!bookingId) {
    throw new Error("bookingId is required");
  }

  const result = await createCheckoutSession(bookingId, customerId!);
  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Stripe checkout session created",
    data: result,
  });
});

export const paymentWebhookHandler = catchAsync(async (req, res) => {
  const sig = req.headers["stripe-signature"];
  const endpointSecret = config.stripe_webhook_secret;

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig as string, endpointSecret || "");
  } catch (err: any) {
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as any;
    const bookingId = session.metadata?.bookingId;
    const paymentId = session.metadata?.paymentId;

    if (!bookingId) {
      res.status(400).send("No bookingId in session metadata");
      return;
    }

    await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.update({
        where: { bookingId },
        data: {
          status: "COMPLETED",
          transactionId: paymentId,
          paidAt: new Date(),
          stripeSessionId: session.id,
        },
      });

      await tx.booking.update({
        where: { id: bookingId },
        data: { status: "PAID" },
      });
    });
  }

  res.json({ received: true });
});

export const getPaymentHistory = catchAsync(async (req, res) => {
  const userId = req.user?.id;
  const payments = await prisma.payment.findMany({
    where: { customerId: userId },
    include: {
      booking: {
        include: { service: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Payment history fetched",
    data: payments,
  });
});

export const getPaymentById = catchAsync(async (req, res) => {
  const paymentId = req.params.id as string;
  const userId = req.user?.id;
  const userRole = req.user?.role;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      booking: {
        include: { service: true },
      },
    },
  });

  if (!payment) {
    throw new Error("Payment not found");
  }

  if (userRole !== "ADMIN" && payment.customerId !== userId) {
    throw new Error("Not authorized: payment does not belong to this customer");
  }

  sendResponse(res, {
    success: true,
    statusCode: 200,
    message: "Payment fetched",
    data: payment,
  });
});