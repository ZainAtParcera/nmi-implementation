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
Object.defineProperty(exports, "__esModule", { value: true });
exports.InMemoryRepository = void 0;
const common_1 = require("@nestjs/common");
const product_entity_1 = require("../entities/product.entity");
let InMemoryRepository = class InMemoryRepository {
    users = new Map();
    savedCards = new Map();
    products = new Map();
    constructor() {
        this.seedProducts();
    }
    seedProducts() {
        const products = [
            new product_entity_1.Product({ id: 'basic', name: 'Basic Plan', price: 10, currency: 'USD', description: 'Perfect for getting started' }),
            new product_entity_1.Product({ id: 'pro', name: 'Pro Plan', price: 25, currency: 'USD', description: 'For growing teams' }),
            new product_entity_1.Product({ id: 'enterprise', name: 'Enterprise Plan', price: 50, currency: 'USD', description: 'For large organizations' }),
        ];
        products.forEach(product => this.products.set(product.id, product));
    }
    createUser(user) {
        this.users.set(user.id, user);
        return user;
    }
    findUserById(id) {
        return this.users.get(id);
    }
    updateUser(id, updates) {
        const user = this.users.get(id);
        if (user) {
            const updated = { ...user, ...updates, updatedAt: new Date() };
            this.users.set(id, updated);
            return updated;
        }
        return undefined;
    }
    findUserByVaultId(vaultId) {
        return Array.from(this.users.values()).find(u => u.customerVaultId === vaultId);
    }
    createSavedCard(card) {
        this.savedCards.set(card.id, card);
        return card;
    }
    findSavedCardById(id) {
        return this.savedCards.get(id);
    }
    findSavedCardsByUserId(userId) {
        return Array.from(this.savedCards.values())
            .filter(card => card.userId === userId)
            .sort((a, b) => {
            if (a.isDefault && !b.isDefault)
                return -1;
            if (!a.isDefault && b.isDefault)
                return 1;
            return b.createdAt.getTime() - a.createdAt.getTime();
        });
    }
    updateSavedCard(id, updates) {
        const card = this.savedCards.get(id);
        if (card) {
            const updated = { ...card, ...updates, updatedAt: new Date() };
            this.savedCards.set(id, updated);
            return updated;
        }
        return undefined;
    }
    deleteSavedCard(id) {
        return this.savedCards.delete(id);
    }
    setDefaultCard(cardId) {
        const card = this.savedCards.get(cardId);
        if (!card)
            return false;
        Array.from(this.savedCards.values())
            .filter(c => c.userId === card.userId && c.id !== cardId)
            .forEach(c => {
            this.savedCards.set(c.id, { ...c, isDefault: false, updatedAt: new Date() });
        });
        this.savedCards.set(cardId, { ...card, isDefault: true, updatedAt: new Date() });
        return true;
    }
    findProductById(id) {
        return this.products.get(id);
    }
    findAllProducts() {
        return Array.from(this.products.values());
    }
    createProduct(product) {
        this.products.set(product.id, product);
        return product;
    }
};
exports.InMemoryRepository = InMemoryRepository;
exports.InMemoryRepository = InMemoryRepository = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], InMemoryRepository);
//# sourceMappingURL=in-memory.repository.js.map