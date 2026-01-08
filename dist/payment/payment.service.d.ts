import { InMemoryRepository } from './repositories/in-memory.repository';
import { SavedCard } from './entities/saved-card.entity';
export declare class PaymentService {
    private readonly repository;
    private readonly nmiSecurityKey;
    private readonly nmiApiUrl;
    constructor(repository: InMemoryRepository);
    processPayment(token: string, productId: string, userId?: string): Promise<{
        success: boolean;
        transactionId: any;
        customerVaultId: any;
        message: string;
        response: any;
        isDevelopment?: undefined;
    } | {
        success: boolean;
        message: any;
        response: any;
        transactionId?: undefined;
        customerVaultId?: undefined;
        isDevelopment?: undefined;
    } | {
        success: boolean;
        transactionId: string;
        customerVaultId: string;
        message: string;
        isDevelopment: boolean;
        response?: undefined;
    }>;
    chargeVault(savedCardId: string, productId: string, userId?: string): Promise<{
        success: boolean;
        transactionId: any;
        message: string;
        response: any;
        isDevelopment?: undefined;
    } | {
        success: boolean;
        message: any;
        response: any;
        transactionId?: undefined;
        isDevelopment?: undefined;
    } | {
        success: boolean;
        transactionId: string;
        message: string;
        isDevelopment: boolean;
        response?: undefined;
    }>;
    private parseNMIResponse;
    private generateOrderId;
    private storeCardDetails;
    private mapCardType;
    private formatExpiry;
    getSavedCards(userId?: string): Promise<SavedCard[]>;
    addCard(token: string, userId?: string): Promise<{
        success: boolean;
        savedCard: SavedCard;
        message: string;
    } | {
        success: boolean;
        message: any;
        savedCard?: undefined;
    } | {
        success: boolean;
        savedCard: SavedCard;
        message: string;
        isDevelopment: boolean;
    }>;
    private addCardToExistingVault;
    private createVaultWithCard;
    getProducts(): Promise<import("./entities/product.entity").Product[]>;
}
