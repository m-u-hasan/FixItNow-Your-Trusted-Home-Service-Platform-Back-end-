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

const getAllTechnicians = async (query: any) => {
    const limit = query.limit ? Number(query.limit) : 10;
    const page = query.page ? Number(query.page) : 1;
    const skip = (page - 1) * limit;
    const sortBy = query.sortBy ? query.sortBy : "createdAt";
    const sortOrder = query.sortOrder ? query.sortOrder : "desc";

    const andConditions: any[] = [];

    if (query.search) {
        andConditions.push({
            OR: [
                { user: { name: { contains: query.search, mode: "insensitive" } } },
                { bio: { contains: query.search, mode: "insensitive" } },
                { location: { contains: query.search, mode: "insensitive" } }
            ]
        });
    }

    if (query.location) {
        andConditions.push({
            location: { contains: query.location, mode: "insensitive" }
        });
    }

    if (query.categoryId) {
        andConditions.push({
            services: {
                some: { categoryId: query.categoryId }
            }
        });
    }

    if (query.minPrice || query.maxPrice) {
        const priceFilter: any = {};

        if (query.minPrice) {
            priceFilter.gte = Number(query.minPrice);
        }

        if (query.maxPrice) {
            priceFilter.lte = Number(query.maxPrice);
        }

        andConditions.push({
            services: {
                some: { price: priceFilter }
            }
        });
    }

    const technicians = await prisma.technicianProfile.findMany({
        where: { AND: andConditions },
        orderBy: {
            [sortBy]: sortOrder
        },
        include: {
            user: {
                omit: {
                    password: true
                }
            },
            services: {
                include: {
                    category: true
                }
            },
            availabilities: true,
            reviews: {
                select: {
                    rating: true
                }
            }
        }
    });

    let data = technicians.map((technician) => {
        const ratings = technician.reviews.map((review) => review.rating);
        const averageRating = ratings.length
            ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
            : 0;

        return { ...technician, averageRating };
    });

    if (query.minRating) {
        const minRating = Number(query.minRating);
        data = data.filter((technician) => technician.averageRating >= minRating);
    }

    const total = data.length;
    const paginated = data.slice(skip, skip + limit);

    return {
        data: paginated,
        meta: {
            page: page,
            limit: limit,
            total: total,
            totalPages: Math.ceil(total / limit)
        }
    };
}

const getTechnicianById = async (id: string) => {
    const technician = await prisma.technicianProfile.findUniqueOrThrow({
        where: { id },
        include: {
            user: {
                omit: {
                    password: true
                }
            },
            services: {
                include: {
                    category: true
                }
            },
            availabilities: true,
            reviews: {
                include: {
                    customer: {
                        omit: {
                            password: true
                        }
                    }
                },
                orderBy: {
                    createdAt: "desc"
                }
            }
        }
    });

    const ratings = technician.reviews.map((review) => review.rating);
    const averageRating = ratings.length
        ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
        : 0;

    return { ...technician, averageRating };
}

export const technicianService = {
    getTechnicianProfileByUserId,
    updateProfile,
    updateAvailability,
    getAllTechnicians,
    getTechnicianById
}