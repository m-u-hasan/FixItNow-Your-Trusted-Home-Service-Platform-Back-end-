
import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import { Prisma } from "../../generated/prisma/client";

export const globalErrorHandler = (
    err: any,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    console.error("Error:", err);

    let statusCode: number = err.statusCode || httpStatus.INTERNAL_SERVER_ERROR;
    let errorMessage: string = err.message || "Internal Server Error";
    let errorName: string = err.name || "InternalServerError";

    // Prisma validation error
    if (err instanceof Prisma.PrismaClientValidationError) {
        statusCode = httpStatus.BAD_REQUEST;
        errorMessage = "Invalid input. Please check the provided data.";
    }

    // Prisma known request error
    else if (err instanceof Prisma.PrismaClientKnownRequestError) {
        switch (err.code) {
            case "P2002":
                statusCode = httpStatus.CONFLICT;
                errorMessage = "A record with this information already exists.";
                break;

            case "P2003":
                statusCode = httpStatus.BAD_REQUEST;
                errorMessage = "Foreign key constraint failed.";
                break;

            case "P2025":
                statusCode = httpStatus.NOT_FOUND;
                errorMessage = "Requested record was not found.";
                break;

            default:
                statusCode = httpStatus.INTERNAL_SERVER_ERROR;
                errorMessage = "A database error occurred.";
        }
    }

    // Prisma initialization error
    else if (err instanceof Prisma.PrismaClientInitializationError) {
        statusCode = httpStatus.SERVICE_UNAVAILABLE;

        if (err.errorCode === "P1000") {
            errorMessage = "Database authentication failed.";
        } else if (err.errorCode === "P1001") {
            errorMessage = "Cannot connect to the database server.";
        } else {
            errorMessage = "Database connection failed.";
        }
    }

    // Prisma unknown request error
    else if (err instanceof Prisma.PrismaClientUnknownRequestError) {
        statusCode = httpStatus.INTERNAL_SERVER_ERROR;
        errorMessage = "An unexpected database error occurred.";
    }

    res.status(statusCode).json({
        success: false,
        statusCode,
        name: errorName,
        message: errorMessage,
        ...(process.env.NODE_ENV === "development" && {
            error: err.stack
        })
    });
};
