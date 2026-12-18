import { BookingStatus } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { ICreateReview } from "./review.interface";

const createReview = async (customerId: string, payload: ICreateReview) => {
    const { bookingId, rating, comment } = payload;

    if (!bookingId || rating === undefined) {
        throw new Error("bookingId and rating are required");
    }

    if (typeof rating !== "number" || rating < 1 || rating > 5) {
        throw new Error("Rating must be between 1 and 5");
    }

    const booking = await prisma.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { review: true }
    });

    if (booking.customerId !== customerId) {
        throw new Error("You can only review your own booking");
    }

    if (booking.status !== BookingStatus.COMPLETED) {
        throw new Error("You can only review a completed booking");
    }

    if (booking.review) {
        throw new Error("This booking already has a review");
    }

    const review = await prisma.review.create({
        data: {
            bookingId,
            customerId,
            technicianId: booking.technicianId,
            rating,
            comment
        }
    });

    return review;
}

export const reviewService = {
    createReview
}