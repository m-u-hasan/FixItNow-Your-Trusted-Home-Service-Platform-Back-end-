import { prisma } from "../../lib/prisma";
import { ICreateBooking } from "./booking.interface";

const bookingInclude = {
    service: true,
    customer: {
        omit: {
            password: true
        }
    },
    technician: {
        include: {
            user: {
                omit: {
                    password: true
                }
            }
        }
    }
}

const createBooking = async (customerId: string, payload: ICreateBooking) => {
    const { serviceId, scheduledAt, notes } = payload;

    if (!serviceId || !scheduledAt) {
        throw new Error("serviceId and scheduledAt are required");
    }

    const scheduledDate = new Date(scheduledAt);

    if (isNaN(scheduledDate.getTime())) {
        throw new Error("scheduledAt must be a valid date");
    }

    const service = await prisma.service.findUnique({
        where: { id: serviceId }
    });

    if (!service) {
        throw new Error("Service not found");
    }

    if (!service.isActive) {
        throw new Error("This service is not available right now");
    }

    const booking = await prisma.booking.create({
        data: {
            customerId,
            technicianId: service.technicianId,
            serviceId: service.id,
            scheduledAt: scheduledDate,
            price: service.price,
            notes
        },
        include: bookingInclude
    });

    return booking;
}

const getBookings = async (user: { id: string; role: string }) => {
    if (user.role === "ADMIN") {
        const bookings = await prisma.booking.findMany({
            orderBy: { createdAt: "desc" },
            include: bookingInclude
        });

        return bookings;
    }

    if (user.role === "TECHNICIAN") {
        const profile = await prisma.technicianProfile.findUniqueOrThrow({
            where: { userId: user.id }
        });

        const bookings = await prisma.booking.findMany({
            where: { technicianId: profile.id },
            orderBy: { createdAt: "desc" },
            include: bookingInclude
        });

        return bookings;
    }

    const bookings = await prisma.booking.findMany({
        where: { customerId: user.id },
        orderBy: { createdAt: "desc" },
        include: bookingInclude
    });

    return bookings;
}

const getBookingById = async (user: { id: string; role: string }, bookingId: string) => {
    const booking = await prisma.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: bookingInclude
    });

    if (user.role === "ADMIN") {
        return booking;
    }

    if (user.role === "TECHNICIAN") {
        const profile = await prisma.technicianProfile.findUniqueOrThrow({
            where: { userId: user.id }
        });

        if (booking.technicianId !== profile.id) {
            throw new Error("You are not allowed to view this booking");
        }

        return booking;
    }

    if (booking.customerId !== user.id) {
        throw new Error("You are not allowed to view this booking");
    }

    return booking;
}

export const bookingService = {
    createBooking,
    getBookings,
    getBookingById
}