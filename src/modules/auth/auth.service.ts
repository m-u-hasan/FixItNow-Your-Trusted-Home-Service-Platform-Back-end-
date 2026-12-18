import bcrypt from "bcryptjs";
import { JwtPayload, SignOptions } from "jsonwebtoken";
import { Role } from "../../../generated/prisma/enums";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import { jwtUtils } from "../../utils/jwt";
import { ILoginUser, IRegisterUser } from "./auth.interface";

const registerUser = async (payload: IRegisterUser) => {
    const { name, email, password, role } = payload;

    if (!name || !email || !password || !role) {
        throw new Error("Name, email, password and role are required");
    }

    if (role === Role.ADMIN) {
        throw new Error("You can not register as admin");
    }

    if (role !== Role.CUSTOMER && role !== Role.TECHNICIAN) {
        throw new Error("Role must be CUSTOMER or TECHNICIAN");
    }

    const isUserExist = await prisma.user.findUnique({
        where: { email }
    });

    if (isUserExist) {
        throw new Error("User with this email already exists");
    }

    const hashedPassword = await bcrypt.hash(password, Number(config.bcrypt_salt_rounds));

    const user = await prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword,
            role,
            ...(role === Role.TECHNICIAN
                ? {
                    technicianProfile: {
                        create: {
                            skills: []
                        }
                    }
                }
                : {})
        },
        omit: {
            password: true
        },
        include: {
            technicianProfile: true
        }
    });

    return user;
}

const loginUser = async (payload: ILoginUser) => {
    const { email, password } = payload;

    const user = await prisma.user.findUniqueOrThrow({
        where: { email }
    });

    if (user.activeStatus === "BLOCKED") {
        throw new Error("Your account has been blocked. Please contact support.");
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password);

    if (!isPasswordMatched) {
        throw new Error("Password is incorrect");
    }

    const jwtPayload = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    };

    const accessToken = jwtUtils.createToken(
        jwtPayload,
        config.jwt_access_secret,
        config.jwt_access_expires_in as SignOptions
    );

    const refreshToken = jwtUtils.createToken(
        jwtPayload,
        config.jwt_refresh_secret,
        config.jwt_refresh_expires_in as SignOptions
    );

    return {
        accessToken,
        refreshToken
    };
}

const getMe = async (id: string) => {
    const user = await prisma.user.findUniqueOrThrow({
        where: { id },
        omit: {
            password: true
        },
        include: {
            technicianProfile: true
        }
    });

    return user;
}

const refreshToken = async (token: string) => {
    if (!token) {
        throw new Error("Refresh token not found");
    }

    const verifiedRefreshToken = jwtUtils.verifyToken(token, config.jwt_refresh_secret);

    if (!verifiedRefreshToken.success) {
        throw new Error(verifiedRefreshToken.error);
    }

    const { id } = verifiedRefreshToken.data as JwtPayload;

    const user = await prisma.user.findUniqueOrThrow({
        where: { id }
    });

    if (user.activeStatus === "BLOCKED") {
        throw new Error("User is blocked!");
    }

    const jwtPayload = {
        id,
        name: user.name,
        email: user.email,
        role: user.role
    };

    const accessToken = jwtUtils.createToken(
        jwtPayload,
        config.jwt_access_secret,
        config.jwt_access_expires_in as SignOptions
    );

    return { accessToken };
}

export const authService = {
    registerUser,
    loginUser,
    getMe,
    refreshToken
}