import { PaymentService } from './payment.service';
export declare class PaymentController {
    private readonly paymentService;
    constructor(paymentService: PaymentService);
    charge(body: {
        token: string;
        productId: string;
        userId?: string;
    }): Promise<{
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
    chargeVault(body: {
        savedCardId: string;
        productId: string;
        userId?: string;
    }): Promise<{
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
    getSavedCards(userId?: string): Promise<import("./entities/saved-card.entity").SavedCard[]>;
    addCard(body: {
        token: string;
        userId?: string;
    }): Promise<{
        success: boolean;
        savedCard: import("./entities/saved-card.entity").SavedCard;
        message: string;
    } | {
        success: boolean;
        message: any;
        savedCard?: undefined;
    } | {
        success: boolean;
        savedCard: import("./entities/saved-card.entity").SavedCard;
        message: string;
        isDevelopment: boolean;
    }>;
    getProducts(): Promise<import("./entities/product.entity").Product[]>;
}
