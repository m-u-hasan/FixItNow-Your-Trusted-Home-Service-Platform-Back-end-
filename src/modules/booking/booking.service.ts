import { BookingStatus } from "../../../generated/prisma/enums";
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

const cancelBooking = async (customerId: string, bookingId: string) => {
    const booking = await prisma.booking.findUniqueOrThrow({
        where: { id: bookingId }
    });

    if (booking.customerId !== customerId) {
        throw new Error("You are not allowed to cancel this booking");
    }

    if (booking.status === BookingStatus.IN_PROGRESS || booking.status === BookingStatus.COMPLETED) {
        throw new Error("You can not cancel a booking that is already in progress or completed");
    }

    if (booking.status === BookingStatus.CANCELLED) {
        throw new Error("This booking is already cancelled");
    }

    if (booking.status === BookingStatus.DECLINED) {
        throw new Error("This booking is already declined");
    }

    const updated = await prisma.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED },
        include: bookingInclude
    });

    return updated;
}

const getTechnicianBookings = async (userId: string) => {
    const profile = await prisma.technicianProfile.findUniqueOrThrow({
        where: { userId }
    });

    const bookings = await prisma.booking.findMany({
        where: { technicianId: profile.id },
        orderBy: { createdAt: "desc" },
        include: bookingInclude
    });

    return bookings;
}

const updateBookingStatusByTechnician = async (userId: string, bookingId: string, status: BookingStatus) => {
    const allowedStatuses: BookingStatus[] = [
        BookingStatus.ACCEPTED,
        BookingStatus.DECLINED,
        BookingStatus.IN_PROGRESS,
        BookingStatus.COMPLETED
    ];

    if (!allowedStatuses.includes(status)) {
        throw new Error("Invalid status update");
    }

    const profile = await prisma.technicianProfile.findUniqueOrThrow({
        where: { userId }
    });

    const booking = await prisma.booking.findUniqueOrThrow({
        where: { id: bookingId }
    });

    if (booking.technicianId !== profile.id) {
        throw new Error("You are not allowed to update this booking");
    }

    if (status === BookingStatus.ACCEPTED || status === BookingStatus.DECLINED) {
        if (booking.status !== BookingStatus.REQUESTED) {
            throw new Error("Only a requested booking can be accepted or declined");
        }
    }

    if (status === BookingStatus.IN_PROGRESS) {
        if (booking.status !== BookingStatus.PAID) {
            throw new Error("Only a paid booking can be marked as in progress");
        }
    }

    if (status === BookingStatus.COMPLETED) {
        if (booking.status !== BookingStatus.IN_PROGRESS) {
            throw new Error("Only an in progress booking can be completed");
        }
    }

    const updated = await prisma.booking.update({
        where: { id: bookingId },
        data: { status },
        include: bookingInclude
    });

    return updated;
}

export const bookingService = {
    createBooking,
    getBookings,
    getBookingById,
    cancelBooking,
    getTechnicianBookings,
    updateBookingStatusByTechnician
}