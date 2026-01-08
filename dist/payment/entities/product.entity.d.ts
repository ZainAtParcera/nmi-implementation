export declare class Product {
    id: string;
    name: string;
    price: number;
    currency: string;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
    constructor(partial: Partial<Product>);
}
