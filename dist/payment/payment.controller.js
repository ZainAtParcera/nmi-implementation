"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentController = void 0;
const common_1 = require("@nestjs/common");
const payment_service_1 = require("./payment.service");
let PaymentController = class PaymentController {
    paymentService;
    constructor(paymentService) {
        this.paymentService = paymentService;
    }
    async charge(body) {
        try {
            const { token, productId, userId = 'default_user' } = body;
            if (!token) {
                throw new common_1.HttpException('Payment token is required', common_1.HttpStatus.BAD_REQUEST);
            }
            if (!productId) {
                throw new common_1.HttpException('Product ID is required', common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.paymentService.processPayment(token, productId, userId);
            return result;
        }
        catch (error) {
            console.error('Payment error:', error.message);
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            throw new common_1.HttpException(error.message || 'Payment processing failed', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async chargeVault(body) {
        try {
            const { savedCardId, productId, userId = 'default_user' } = body;
            if (!savedCardId) {
                throw new common_1.HttpException('Saved card ID is required', common_1.HttpStatus.BAD_REQUEST);
            }
            if (!productId) {
                throw new common_1.HttpException('Product ID is required', common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.paymentService.chargeVault(savedCardId, productId, userId);
            return result;
        }
        catch (error) {
            console.error('Vault charge error:', error.message);
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            throw new common_1.HttpException(error.message || 'Vault payment processing failed', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getSavedCards(userId = 'default_user') {
        try {
            const cards = await this.paymentService.getSavedCards(userId);
            return cards;
        }
        catch (error) {
            console.error('Get saved cards error:', error.message);
            throw new common_1.HttpException('Failed to retrieve saved cards', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async addCard(body) {
        try {
            const { token, userId = 'default_user' } = body;
            if (!token) {
                throw new common_1.HttpException('Payment token is required', common_1.HttpStatus.BAD_REQUEST);
            }
            const result = await this.paymentService.addCard(token, userId);
            return result;
        }
        catch (error) {
            console.error('Add card error:', error.message);
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            throw new common_1.HttpException(error.message || 'Failed to add card', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getProducts() {
        try {
            const products = await this.paymentService.getProducts();
            return products;
        }
        catch (error) {
            console.error('Get products error:', error.message);
            throw new common_1.HttpException('Failed to retrieve products', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.PaymentController = PaymentController;
__decorate([
    (0, common_1.Post)('charge'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "charge", null);
__decorate([
    (0, common_1.Post)('charge-vault'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "chargeVault", null);
__decorate([
    (0, common_1.Get)('saved-cards'),
    __param(0, (0, common_1.Query)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "getSavedCards", null);
__decorate([
    (0, common_1.Post)('add-card'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "addCard", null);
__decorate([
    (0, common_1.Get)('products'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "getProducts", null);
exports.PaymentController = PaymentController = __decorate([
    (0, common_1.Controller)('payments'),
    __metadata("design:paramtypes", [payment_service_1.PaymentService])
], PaymentController);
//# sourceMappingURL=payment.controller.js.map