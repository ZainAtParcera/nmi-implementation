export declare class User {
    id: string;
    customerVaultId?: string;
    email?: string;
    createdAt: Date;
    updatedAt: Date;
    constructor(partial: Partial<User>);
}
