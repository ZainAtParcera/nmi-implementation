"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Product = void 0;
class Product {
    id;
    name;
    price;
    currency;
    description;
    createdAt;
    updatedAt;
    constructor(partial) {
        Object.assign(this, partial);
        this.currency = this.currency || 'USD';
        this.createdAt = this.createdAt || new Date();
        this.updatedAt = this.updatedAt || new Date();
    }
}
exports.Product = Product;
//# sourceMappingURL=product.entity.js.map