import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { serviceService } from "./service.service";

const createService = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id as string;

    const result = await serviceService.createService(userId, req.body);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.CREATED,
        message: "Service created successfully",
        data: result
    });
});

const getMyServices = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id as string;

    const result = await serviceService.getMyServices(userId);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Services fetched successfully",
        data: result
    });
});

const updateService = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id as string;
    const serviceId = req.params.id as string;

    const result = await serviceService.updateService(userId, serviceId, req.body);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Service updated successfully",
        data: result
    });
});

const deleteService = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?.id as string;
    const serviceId = req.params.id as string;

    await serviceService.deleteService(userId, serviceId);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Service deleted successfully",
        data: null
    });
});

const getAllServices = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const result = await serviceService.getAllServices(req.query);

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Services fetched successfully",
        data: result.data,
        meta: result.meta
    });
});

export const serviceController = {
    createService,
    getMyServices,
    updateService,
    deleteService,
    getAllServices
}