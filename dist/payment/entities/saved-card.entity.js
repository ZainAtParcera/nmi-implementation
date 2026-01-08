"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SavedCard = void 0;
class SavedCard {
    id;
    userId;
    customerVaultId;
    last4;
    brand;
    expiry;
    isDefault;
    createdAt;
    updatedAt;
    constructor(partial) {
        Object.assign(this, partial);
        this.isDefault = this.isDefault || false;
        this.createdAt = this.createdAt || new Date();
        this.updatedAt = this.updatedAt || new Date();
    }
}
exports.SavedCard = SavedCard;
//# sourceMappingURL=saved-card.entity.js.map