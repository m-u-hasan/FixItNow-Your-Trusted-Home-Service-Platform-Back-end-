import bcrypt from "bcryptjs";
import { Role } from "../../../generated/prisma/enums";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import { IRegisterUser } from "./auth.interface";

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
            role
        },
        omit: {
            password: true
        }
    });

    return user;
}

export const authService = {
    registerUser
}