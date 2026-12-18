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
        where: { id: serviceId }
    });

    if (!existing) {
        throw new Error("Service not found");
    }

    if (existing.technicianId !== profile.id) {
        throw new Error("You are not the owner of this service");
    }

    await prisma.service.delete({
        where: { id: serviceId }
    });
}

export const serviceService = {
    createService,
    getMyServices,
    updateService,
    deleteService
}