"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.User = void 0;
class User {
    id;
    customerVaultId;
    email;
    createdAt;
    updatedAt;
    constructor(partial) {
        Object.assign(this, partial);
        this.createdAt = this.createdAt || new Date();
        this.updatedAt = this.updatedAt || new Date();
    }
}
exports.User = User;
//# sourceMappingURL=user.entity.js.map