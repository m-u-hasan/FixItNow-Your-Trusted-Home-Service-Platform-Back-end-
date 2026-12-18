import { prisma } from "../../lib/prisma";
import { IUpdateAvailability, IUpdateTechnicianProfile } from "./technician.interface";

const getTechnicianProfileByUserId = async (userId: string) => {
    const profile = await prisma.technicianProfile.findUniqueOrThrow({
        where: { userId }
    });

    return profile;
}

const updateProfile = async (userId: string, payload: IUpdateTechnicianProfile) => {
    const { bio, experienceYears, skills, location } = payload;

    if (experienceYears !== undefined && experienceYears < 0) {
        throw new Error("Experience years can not be negative");
    }

    const profile = await prisma.technicianProfile.upsert({
        where: { userId },
        update: {
            bio,
            experienceYears,
            skills,
            location
        },
        create: {
            userId,
            bio,
            experienceYears: experienceYears ?? 0,
            skills: skills ?? [],
            location
        }
    });

    return profile;
}

const updateAvailability = async (userId: string, payload: IUpdateAvailability) => {
    const { slots } = payload;

    if (!Array.isArray(slots)) {
        throw new Error("Slots array is required");
    }

    for (const slot of slots) {
        if (slot.dayOfWeek === undefined || slot.dayOfWeek < 0 || slot.dayOfWeek > 6) {
            throw new Error("dayOfWeek must be between 0 and 6");
        }

        if (!slot.startTime || !slot.endTime) {
            throw new Error("startTime and endTime are required for every slot");
        }
    }

    const profile = await prisma.technicianProfile.findUniqueOrThrow({
        where: { userId }
    });

    const result = await prisma.$transaction(async (tx) => {
        await tx.availability.deleteMany({
            where: { technicianId: profile.id }
        });

        for (const slot of slots) {
            await tx.availability.create({
                data: {
                    technicianId: profile.id,
                    dayOfWeek: slot.dayOfWeek,
                    startTime: slot.startTime,
                    endTime: slot.endTime
                }
            });
        }

        const availabilities = await tx.availability.findMany({
            where: { technicianId: profile.id },
            orderBy: { dayOfWeek: "asc" }
        });

        return availabilities;
    });

    return result;
}

export const technicianService = {
    getTechnicianProfileByUserId,
    updateProfile,
    updateAvailability
}