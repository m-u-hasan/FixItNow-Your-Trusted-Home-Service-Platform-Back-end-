import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { BookingStatus } from "../../../generated/prisma/enums";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { bookingService } from "./booking.service";

const createBooking = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const customerId = req.user?.id as string;

    const result = await bookingService.createBooking(customerId, req.body);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.CREATED,
        message: "Booking created successfully",
        data: result
    });
});

const getBookings = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user!;

    const result = await bookingService.getBookings({ id: user.id, role: user.role });

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Bookings fetched successfully",
        data: result
    });
});

const getBookingById = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user!;
    const bookingId = req.params.id as string;

    const result = await bookingService.getBookingById({ id: user.id, role: user.role }, bookingId);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Booking fetched successfully",
        data: result
    });
});

const cancelBooking = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const customerId = req.user?.id as string;
    const bookingId = req.params.id as string;

    const result = await bookingService.cancelBooking(customerId, bookingId);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Booking cancelled successfully",
        data: result
    });
});

const getTechnicianBookings = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id as string;

    const result = await bookingService.getTechnicianBookings(userId);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Bookings fetched successfully",
        data: result
    });
});

const updateBookingStatus = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id as string;
    const bookingId = req.params.id as string;
    const status = req.body.status as BookingStatus;

    const result = await bookingService.updateBookingStatusByTechnician(userId, bookingId, status);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Booking status updated successfully",
        data: result
    });
});

export const bookingController = {
    createBooking,
    getBookings,
    getBookingById,
    cancelBooking,
    getTechnicianBookings,
    updateBookingStatus
}