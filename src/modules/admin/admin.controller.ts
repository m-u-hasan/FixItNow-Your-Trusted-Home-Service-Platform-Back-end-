import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { ActiveStatus, Role } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";

const getAllUsers = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const role = req.query.role as string | undefined;

    const users = await prisma.user.findMany({
        where: role ? { role: role as Role } : {},
        orderBy: { createdAt: "desc" },
        omit: {
            password: true
        }
    });

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Users fetched successfully",
        data: users
    });
});

const updateUserStatus = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const id = req.params.id as string;
    const { activeStatus } = req.body;

    if (activeStatus !== ActiveStatus.ACTIVE && activeStatus !== ActiveStatus.BLOCKED) {
        throw new Error("activeStatus must be ACTIVE or BLOCKED");
    }

    const user = await prisma.user.update({
        where: { id },
        data: { activeStatus },
        omit: {
            password: true
        }
    });

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "User status updated successfully",
        data: user
    });
});

const getAllBookings = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const bookings = await prisma.booking.findMany({
        orderBy: { createdAt: "desc" },
        include: {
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
    });

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Bookings fetched successfully",
        data: bookings
    });
});

const getAllCategories = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const categories = await prisma.category.findMany({
        orderBy: { name: "asc" }
    });

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "Categories fetched successfully",
        data: categories
    });
});

const createCategory = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const { name, description } = req.body;

    if (!name) {
        throw new Error("Category name is required");
    }

    const category = await prisma.category.create({
        data: {
            name,
            description
        }
    });

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.CREATED,
        message: "Category created successfully",
        data: category
    });
});

export const adminController = {
    getAllUsers,
    updateUserStatus,
    getAllBookings,
    getAllCategories,
    createCategory
}