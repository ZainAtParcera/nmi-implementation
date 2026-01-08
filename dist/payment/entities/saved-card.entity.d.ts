export declare class SavedCard {
    id: string;
    userId: string;
    customerVaultId: string;
    last4: string;
    brand: string;
    expiry: string;
    isDefault: boolean;
    createdAt: Date;
    updatedAt: Date;
    constructor(partial: Partial<SavedCard>);
}
