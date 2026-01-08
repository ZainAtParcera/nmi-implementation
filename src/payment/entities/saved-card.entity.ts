export class SavedCard {
  id: string;
  userId: string;
  customerVaultId: string;
  last4: string;
  brand: string;
  expiry: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<SavedCard>) {
    Object.assign(this, partial);
    this.isDefault = this.isDefault || false;
    this.createdAt = this.createdAt || new Date();
    this.updatedAt = this.updatedAt || new Date();
  }
}
