import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { technicianService } from "./technician.service";

const updateProfile = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id as string;

    const result = await technicianService.updateProfile(userId, req.body);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Technician profile updated successfully",
        data: result
    });
});

const updateAvailability = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id as string;

    const result = await technicianService.updateAvailability(userId, req.body);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Availability updated successfully",
        data: result
    });
});

const getAllTechnicians = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const result = await technicianService.getAllTechnicians(req.query);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Technicians fetched successfully",
        data: result.data,
        meta: result.meta
    });
});

const getTechnicianById = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const id = req.params.id as string;

    const result = await technicianService.getTechnicianById(id);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Technician fetched successfully",
        data: result
    });
});

export const technicianController = {
    updateProfile,
    updateAvailability,
    getAllTechnicians,
    getTechnicianById
}