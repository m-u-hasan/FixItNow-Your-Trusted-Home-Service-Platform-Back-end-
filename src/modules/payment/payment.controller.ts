import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { createCheckoutSession } from "./payment.service";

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