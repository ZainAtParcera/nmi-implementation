export class Product {
  id: string;
  name: string;
  price: number;
  currency: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<Product>) {
    Object.assign(this, partial);
    this.currency = this.currency || 'USD';
    this.createdAt = this.createdAt || new Date();
    this.updatedAt = this.updatedAt || new Date();
  }
}
