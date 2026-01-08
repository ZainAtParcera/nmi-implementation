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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = __importDefault(require("axios"));
const in_memory_repository_1 = require("./repositories/in-memory.repository");
const user_entity_1 = require("./entities/user.entity");
const saved_card_entity_1 = require("./entities/saved-card.entity");
let PaymentService = class PaymentService {
    repository;
    nmiSecurityKey;
    nmiApiUrl;
    constructor(repository) {
        this.repository = repository;
        this.nmiSecurityKey = process.env.NMI_SECURITY_KEY || '';
        this.nmiApiUrl = process.env.NMI_API_URL || 'https://secure.networkmerchants.com/api/transact.php';
        if (!this.nmiSecurityKey) {
            console.warn('⚠️  Warning: NMI_SECURITY_KEY not set in environment variables');
        }
        else {
            console.log('✅ NMI Payment Gateway configured');
        }
    }
    async processPayment(token, productId, userId = 'default_user') {
        try {
            const product = this.repository.findProductById(productId);
            if (!product) {
                throw new common_1.HttpException('Product not found', common_1.HttpStatus.NOT_FOUND);
            }
            let user = this.repository.findUserById(userId);
            if (!user) {
                user = this.repository.createUser(new user_entity_1.User({ id: userId }));
            }
            const orderid = this.generateOrderId(userId, productId);
            const params = new URLSearchParams({
                security_key: this.nmiSecurityKey,
                payment_token: token,
                amount: product.price.toFixed(2),
                type: 'sale',
                customer_vault: 'add_customer',
                orderid: orderid,
            });
            console.log('🔄 Processing payment with NMI...');
            console.log('💵 Amount:', product.price);
            console.log('🛍️  Product:', product.name);
            console.log('🎟️  Token:', token);
            console.log('📋 Order ID:', orderid);
            console.log('💾 Customer Vault: Enabled');
            const response = await axios_1.default.post(this.nmiApiUrl, params.toString(), {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            });
            const result = this.parseNMIResponse(response.data);
            console.log('📋 NMI Response:', result);
            if (result.response === '1') {
                console.log(`✅ Payment successful! Transaction ID: ${result.transactionid}`);
                const customerVaultId = result.customer_vault_id;
                if (customerVaultId) {
                    console.log(`🔐 Customer Vault ID: ${customerVaultId}`);
                    user = this.repository.updateUser(userId, { customerVaultId });
                    await this.storeCardDetails(userId, customerVaultId, result, true);
                }
                return {
                    success: true,
                    transactionId: result.transactionid,
                    customerVaultId: customerVaultId || null,
                    message: 'Payment processed successfully',
                    response: result,
                };
            }
            else if (result.response === '2') {
                console.log(`❌ Payment declined: ${result.responsetext}`);
                return {
                    success: false,
                    message: result.responsetext || 'Payment declined',
                    response: result,
                };
            }
            else if (result.response === '3') {
                console.log(`⚠️ Payment error: ${result.responsetext}`);
                return {
                    success: false,
                    message: result.responsetext || 'Payment error',
                    response: result,
                };
            }
            else {
                return {
                    success: false,
                    message: result.responsetext || 'Unknown payment response',
                    response: result,
                };
            }
        }
        catch (error) {
            console.error('❌ NMI API Error:', error.message);
            if (!this.nmiSecurityKey || this.nmiSecurityKey === 'your_security_key_here') {
                const mockTransactionId = 'DEV-' + Date.now();
                const mockVaultId = 'VAULT-' + Date.now();
                console.log(`🧪 Development mode: Mock transaction ${mockTransactionId}`);
                let user = this.repository.findUserById(userId);
                if (!user) {
                    user = this.repository.createUser(new user_entity_1.User({ id: userId, customerVaultId: mockVaultId }));
                }
                else {
                    user = this.repository.updateUser(userId, { customerVaultId: mockVaultId });
                }
                await this.storeCardDetails(userId, mockVaultId, {
                    cc_number: '************4242',
                    cc_type: 'visa',
                    cc_exp: '1226'
                }, true);
                return {
                    success: true,
                    transactionId: mockTransactionId,
                    customerVaultId: mockVaultId,
                    message: 'Payment processed successfully (Development Mode)',
                    isDevelopment: true,
                };
            }
            throw new common_1.HttpException('Failed to process payment', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async chargeVault(savedCardId, productId, userId = 'default_user') {
        try {
            const savedCard = this.repository.findSavedCardById(savedCardId);
            if (!savedCard) {
                throw new common_1.HttpException('Saved card not found', common_1.HttpStatus.NOT_FOUND);
            }
            if (savedCard.userId !== userId) {
                throw new common_1.HttpException('Unauthorized', common_1.HttpStatus.UNAUTHORIZED);
            }
            const product = this.repository.findProductById(productId);
            if (!product) {
                throw new common_1.HttpException('Product not found', common_1.HttpStatus.NOT_FOUND);
            }
            const orderid = this.generateOrderId(userId, productId);
            const params = new URLSearchParams({
                security_key: this.nmiSecurityKey,
                customer_vault_id: savedCard.customerVaultId,
                amount: product.price.toFixed(2),
                type: 'sale',
                orderid: orderid,
            });
            console.log('🔄 Charging customer vault...');
            console.log('💵 Amount:', product.price);
            console.log('🛍️  Product:', product.name);
            console.log('🔐 Vault ID:', savedCard.customerVaultId);
            console.log('📋 Order ID:', orderid);
            const response = await axios_1.default.post(this.nmiApiUrl, params.toString(), {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            });
            const result = this.parseNMIResponse(response.data);
            console.log('📋 NMI Response:', result);
            if (result.response === '1') {
                console.log(`✅ Vault charge successful! Transaction ID: ${result.transactionid}`);
                return {
                    success: true,
                    transactionId: result.transactionid,
                    message: 'Vault payment processed successfully',
                    response: result,
                };
            }
            else if (result.response === '2') {
                console.log(`❌ Vault charge declined: ${result.responsetext}`);
                return {
                    success: false,
                    message: result.responsetext || 'Payment declined',
                    response: result,
                };
            }
            else if (result.response === '3') {
                console.log(`⚠️ Vault charge error: ${result.responsetext}`);
                return {
                    success: false,
                    message: result.responsetext || 'Payment error',
                    response: result,
                };
            }
            else {
                return {
                    success: false,
                    message: result.responsetext || 'Unknown payment response',
                    response: result,
                };
            }
        }
        catch (error) {
            console.error('❌ NMI Vault API Error:', error.message);
            if (!this.nmiSecurityKey || this.nmiSecurityKey === 'your_security_key_here') {
                const mockTransactionId = 'DEV-VAULT-' + Date.now();
                console.log(`🧪 Development mode: Mock vault transaction ${mockTransactionId}`);
                return {
                    success: true,
                    transactionId: mockTransactionId,
                    message: 'Vault payment processed successfully (Development Mode)',
                    isDevelopment: true,
                };
            }
            throw new common_1.HttpException('Failed to process vault payment', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    parseNMIResponse(data) {
        const params = new URLSearchParams(data);
        const result = {};
        for (const [key, value] of params.entries()) {
            result[key] = value;
        }
        return result;
    }
    generateOrderId(userId, productId) {
        const timestamp = Date.now();
        return `pay_${userId}_${productId}_${timestamp}`;
    }
    async storeCardDetails(userId, customerVaultId, nmiResponse, isDefault = false) {
        const ccNumber = nmiResponse.cc_number || '';
        const last4 = ccNumber.slice(-4);
        const brand = this.mapCardType(nmiResponse.cc_type || 'unknown');
        const expiry = this.formatExpiry(nmiResponse.cc_exp || '');
        const cardId = `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const savedCard = new saved_card_entity_1.SavedCard({
            id: cardId,
            userId,
            customerVaultId,
            last4,
            brand,
            expiry,
            isDefault,
        });
        this.repository.createSavedCard(savedCard);
        console.log(`💳 Saved card: ${brand} ending in ${last4}`);
        return savedCard;
    }
    mapCardType(ccType) {
        const typeMap = {
            'visa': 'Visa',
            'mastercard': 'Mastercard',
            'amex': 'American Express',
            'discover': 'Discover',
            'diners': 'Diners Club',
            'jcb': 'JCB',
        };
        return typeMap[ccType.toLowerCase()] || ccType;
    }
    formatExpiry(exp) {
        if (exp.length === 4) {
            return `${exp.substr(0, 2)}/${exp.substr(2, 2)}`;
        }
        return exp;
    }
    async getSavedCards(userId = 'default_user') {
        return this.repository.findSavedCardsByUserId(userId);
    }
    async addCard(token, userId = 'default_user') {
        try {
            let user = this.repository.findUserById(userId);
            if (!user) {
                user = this.repository.createUser(new user_entity_1.User({ id: userId }));
            }
            if (user.customerVaultId) {
                return await this.addCardToExistingVault(user.customerVaultId, token, userId);
            }
            return await this.createVaultWithCard(token, userId);
        }
        catch (error) {
            console.error('❌ Add Card Error:', error.message);
            if (!this.nmiSecurityKey || this.nmiSecurityKey === 'your_security_key_here') {
                const mockVaultId = 'VAULT-' + Date.now();
                let user = this.repository.findUserById(userId);
                if (!user) {
                    user = this.repository.createUser(new user_entity_1.User({ id: userId, customerVaultId: mockVaultId }));
                }
                else if (!user.customerVaultId) {
                    user = this.repository.updateUser(userId, { customerVaultId: mockVaultId });
                }
                const vaultId = user?.customerVaultId || mockVaultId;
                const savedCard = await this.storeCardDetails(userId, vaultId, {
                    cc_number: '************5454',
                    cc_type: 'mastercard',
                    cc_exp: '0327'
                }, false);
                return {
                    success: true,
                    savedCard,
                    message: 'Card added successfully (Development Mode)',
                    isDevelopment: true,
                };
            }
            throw new common_1.HttpException('Failed to add card', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async addCardToExistingVault(customerVaultId, token, userId) {
        const params = new URLSearchParams({
            security_key: this.nmiSecurityKey,
            customer_vault_id: customerVaultId,
            payment_token: token,
            customer_vault: 'update_customer',
        });
        console.log('🔄 Adding card to existing vault...');
        console.log('🔐 Vault ID:', customerVaultId);
        const response = await axios_1.default.post(this.nmiApiUrl, params.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        });
        const result = this.parseNMIResponse(response.data);
        console.log('📋 NMI Response:', result);
        if (result.response === '1') {
            const savedCard = await this.storeCardDetails(userId, customerVaultId, result, false);
            console.log('✅ Card added to vault');
            return {
                success: true,
                savedCard,
                message: 'Card added successfully',
            };
        }
        else {
            return {
                success: false,
                message: result.responsetext || 'Failed to add card',
            };
        }
    }
    async createVaultWithCard(token, userId) {
        const params = new URLSearchParams({
            security_key: this.nmiSecurityKey,
            payment_token: token,
            amount: '0.00',
            type: 'validate',
            customer_vault: 'add_customer',
        });
        console.log('🔄 Creating new vault with card...');
        const response = await axios_1.default.post(this.nmiApiUrl, params.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
        });
        const result = this.parseNMIResponse(response.data);
        console.log('📋 NMI Response:', result);
        if (result.response === '1' && result.customer_vault_id) {
            const customerVaultId = result.customer_vault_id;
            this.repository.updateUser(userId, { customerVaultId });
            const savedCard = await this.storeCardDetails(userId, customerVaultId, result, true);
            console.log('✅ Vault created with card');
            return {
                success: true,
                savedCard,
                customerVaultId,
                message: 'Card added successfully',
            };
        }
        else {
            return {
                success: false,
                message: result.responsetext || 'Failed to add card',
            };
        }
    }
    async getProducts() {
        return this.repository.findAllProducts();
    }
};
exports.PaymentService = PaymentService;
exports.PaymentService = PaymentService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [in_memory_repository_1.InMemoryRepository])
], PaymentService);
//# sourceMappingURL=payment.service.js.map