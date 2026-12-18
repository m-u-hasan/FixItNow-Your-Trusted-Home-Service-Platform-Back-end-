
import { NextFunction, Request, Response } from "express";
import { JwtPayload } from "jsonwebtoken";
import { Role } from "../../generated/prisma/enums";
import config from "../config";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/appError";
import { catchAsync } from "../utils/catchAsync";
import { jwtUtils } from "../utils/jwt";

declare global {
    namespace Express {
        interface Request {
            user?: {
                email: string;
                name: string;
                id: string;
                role: Role;
            };
        }
    }
}

export const auth = (...requiredRoles: Role[]) => {
    return catchAsync(async (req: Request, res: Response, next: NextFunction) => {

        // Get access token from cookie or Authorization header
        const token = req.cookies.accessToken ||
            (req.headers.authorization?.startsWith("Bearer ")
                ? req.headers.authorization.split(" ")[1]
                : req.headers.authorization);

        if (!token) {
            throw new AppError(
                401,
                "You are not logged in. Please log in to access this resource."
            );
        }

        // Verify JWT
        const verifiedToken = jwtUtils.verifyToken(
            token,
            config.jwt_access_secret
        );

        if (!verifiedToken.success) {
            throw new AppError(401, "Invalid or expired access token.");
        }

        const { email, id } = verifiedToken.data as JwtPayload;

        if (!email || !id) {
            throw new AppError(401, "Invalid access token payload.");
        }

        // Find user from database
        const user = await prisma.user.findUnique({
            where: {
                id,
                email
            }
        });

        if (!user) {
            throw new AppError(
                401,
                "User not found. Please log in again."
            );
        }

        // Check account status
        if (user.activeStatus === "BLOCKED") {
            throw new AppError(
                403,
                "Your account has been blocked. Please contact support."
            );
        }

        // Check role using current database value
        if (requiredRoles.length && !requiredRoles.includes(user.role)) {
            throw new AppError(
                403,
                "Forbidden. You don't have permission to access this resource."
            );
        }

        // Attach authenticated user to request
        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        next();
    });
};
