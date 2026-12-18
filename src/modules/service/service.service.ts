import { prisma } from "../../lib/prisma";
import { technicianService } from "../technician/technician.service";
import { ICreateService, IUpdateService } from "./service.interface";

const createService = async (userId: string, payload: ICreateService) => {
    const { title, description, price, categoryId, location } = payload;

    if (!title || !description || price === undefined || !categoryId) {
        throw new Error("Title, description, price and categoryId are required");
    }

    if (typeof price !== "number" || price <= 0) {
        throw new Error("Price must be a positive number");
    }

    const profile = await technicianService.getTechnicianProfileByUserId(userId);

    const category = await prisma.category.findUnique({
        where: { id: categoryId }
    });

    if (!category) {
        throw new Error("Category not found");
    }

    const service = await prisma.service.create({
        data: {
            title,
            description,
            price,
            categoryId,
            location,
            technicianId: profile.id
        },
        include: {
            category: true
        }
    });

    return service;
}

const getMyServices = async (userId: string) => {
    const profile = await technicianService.getTechnicianProfileByUserId(userId);

    const services = await prisma.service.findMany({
        where: { technicianId: profile.id },
        orderBy: { createdAt: "desc" },
        include: {
            category: true
        }
    });

    return services;
}

const updateService = async (userId: string, serviceId: string, payload: IUpdateService) => {
    const profile = await technicianService.getTechnicianProfileByUserId(userId);

    const existing = await prisma.service.findUnique({
        where: { id: serviceId }
    });

    if (!existing) {
        throw new Error("Service not found");
    }

    if (existing.technicianId !== profile.id) {
        throw new Error("You are not the owner of this service");
    }

    if (payload.price !== undefined && payload.price <= 0) {
        throw new Error("Price must be a positive number");
    }

    if (payload.categoryId) {
        const category = await prisma.category.findUnique({
            where: { id: payload.categoryId }
        });

        if (!category) {
            throw new Error("Category not found");
        }
    }

    const updated = await prisma.service.update({
        where: { id: serviceId },
        data: payload,
        include: {
            category: true
        }
    });

    return updated;
}

const deleteService = async (userId: string, serviceId: string) => {
    const profile = await technicianService.getTechnicianProfileByUserId(userId);

    const existing = await prisma.service.findUnique({
        where: { id: serviceId },
        include: {
            _count: {
                select: { bookings: true }
            }
        }
    });

    if (!existing) {
        throw new Error("Service not found");
    }

    if (existing.technicianId !== profile.id) {
        throw new Error("You are not the owner of this service");
    }

    if (existing._count.bookings > 0) {
        throw new Error("Can not delete a service that has bookings");
    }

    await prisma.service.delete({
        where: { id: serviceId }
    });
}

const getAllServices = async (query: any) => {
    const limit = query.limit ? Number(query.limit) : 10;
    const page = query.page ? Number(query.page) : 1;
    const skip = (page - 1) * limit;
    const sortBy = query.sortBy ? query.sortBy : "createdAt";
    const sortOrder = query.sortOrder ? query.sortOrder : "desc";

    const andConditions: any[] = [];

    if (query.search) {
        andConditions.push({
            OR: [
                { title: { contains: query.search, mode: "insensitive" } },
                { description: { contains: query.search, mode: "insensitive" } }
            ]
        });
    }

    if (query.categoryId) {
        andConditions.push({ categoryId: query.categoryId });
    }

    if (query.location) {
        andConditions.push({
            location: { contains: query.location, mode: "insensitive" }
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

        andConditions.push({ price: priceFilter });
    }

    andConditions.push({ isActive: true });

    const services = await prisma.service.findMany({
        where: { AND: andConditions },
        take: limit,
        skip: skip,
        orderBy: {
            [sortBy]: sortOrder
        },
        include: {
            category: true,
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

    const total = await prisma.service.count({
        where: { AND: andConditions }
    });

    return {
        data: services,
        meta: {
            page: page,
            limit: limit,
            total: total,
            totalPages: Math.ceil(total / limit)
        }
    };
}

export const serviceService = {
    createService,
    getMyServices,
    updateService,
    deleteService,
    getAllServices
}