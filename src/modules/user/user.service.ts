import { prisma } from "../../lib/prisma";
import { IUpdateMyProfile } from "./user.interface";

const updateMyProfile = async (userId: string, payload: IUpdateMyProfile) => {
    const { name } = payload;

    if (!name) {
        throw new Error("Name is required");
    }

    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { name },
        omit: {
            password: true
        }
    });

    return updatedUser;
}

export const userService = {
    updateMyProfile
}