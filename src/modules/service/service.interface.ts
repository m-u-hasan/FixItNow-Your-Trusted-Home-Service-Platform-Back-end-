export interface ICreateService {
    title: string;
    description: string;
    price: number;
    categoryId: string;
    location?: string;
}

export interface IUpdateService {
    title?: string;
    description?: string;
    price?: number;
    categoryId?: string;
    location?: string;
    isActive?: boolean;
}