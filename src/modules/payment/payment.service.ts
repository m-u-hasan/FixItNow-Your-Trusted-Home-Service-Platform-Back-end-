import { prisma } from "../../lib/prisma";
import { stripe } from "../../lib/stripe";
import config from "../../config";

export async function createCheckoutSession(bookingId: string, customerId: string) {
  // Find the booking and verify it belongs to the customer
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: true, customer: true },
  });

  if (!booking) {
    throw new Error("Booking not found");
  }

  if (booking.customerId !== customerId) {
    throw new Error("Not authorized: booking does not belong to this customer");
  }

  if (booking.status !== "ACCEPTED") {
    throw new Error("Booking must be ACCEPTED to create payment");
  }

  // Check if payment already exists
  const existingPayment = await prisma.payment.findUnique({
    where: { bookingId },
  });

  if (existingPayment && existingPayment.status === "COMPLETED") {
    throw new Error("Payment already completed for this booking");
  }

  // Calculate amount in poisha (smallest BDT unit)
  const amountInPoisha = Math.round(booking.service.price * 100);

  // Create or reuse payment record
  let paymentRecord;
  if (existingPayment) {
    paymentRecord = await prisma.payment.update({
      where: { bookingId },
      data: {
        status: "PENDING",
        amount: booking.service.price,
        currency: config.stripe_currency,
      },
    });
  } else {
    paymentRecord = await prisma.payment.create({
      data: {
        bookingId,
        customerId,
        amount: booking.service.price,
        currency: config.stripe_currency,
        status: "PENDING",
      },
    });
  }

  // Create Stripe Checkout Session
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: config.stripe_currency,
          unit_amount: amountInPoisha,
          product_data: {
            name: `Booking ${booking.id} - ${booking.service.title}`,
          },
        },
        quantity: 1,
      },
    ],
    customer_email: booking.customer.email,
    success_url: `${config.app_url}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${config.app_url}/payment/cancel`,
    metadata: {
      bookingId,
      paymentId: paymentRecord.id,
      customerId,
    },
  });

  // Save stripeSessionId
  await prisma.payment.update({
    where: { bookingId },
    data: { stripeSessionId: session.id },
  });

  return { sessionId: session.id, url: session.url };
}