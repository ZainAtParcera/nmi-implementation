import { Injectable } from '@nestjs/common';
import { User } from '../entities/user.entity';
import { SavedCard } from '../entities/saved-card.entity';
import { Product } from '../entities/product.entity';

@Injectable()
export class InMemoryRepository {
  private users: Map<string, User> = new Map();
  private savedCards: Map<string, SavedCard> = new Map();
  private products: Map<string, Product> = new Map();

  constructor() {
    // Initialize with sample products
    this.seedProducts();
  }

  private seedProducts() {
    const products = [
      new Product({ id: 'basic', name: 'Basic Plan', price: 10, currency: 'USD', description: 'Perfect for getting started' }),
      new Product({ id: 'pro', name: 'Pro Plan', price: 25, currency: 'USD', description: 'For growing teams' }),
      new Product({ id: 'enterprise', name: 'Enterprise Plan', price: 50, currency: 'USD', description: 'For large organizations' }),
    ];

    products.forEach(product => this.products.set(product.id, product));
  }

  // User operations
  createUser(user: User): User {
    this.users.set(user.id, user);
    return user;
  }

  findUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  updateUser(id: string, updates: Partial<User>): User | undefined {
    const user = this.users.get(id);
    if (user) {
      const updated = { ...user, ...updates, updatedAt: new Date() };
      this.users.set(id, updated);
      return updated;
    }
    return undefined;
  }

  findUserByVaultId(vaultId: string): User | undefined {
    return Array.from(this.users.values()).find(u => u.customerVaultId === vaultId);
  }

  // SavedCard operations
  createSavedCard(card: SavedCard): SavedCard {
    this.savedCards.set(card.id, card);
    return card;
  }

  findSavedCardById(id: string): SavedCard | undefined {
    return this.savedCards.get(id);
  }

  findSavedCardsByUserId(userId: string): SavedCard[] {
    return Array.from(this.savedCards.values())
      .filter(card => card.userId === userId)
      .sort((a, b) => {
        if (a.isDefault && !b.isDefault) return -1;
        if (!a.isDefault && b.isDefault) return 1;
        return b.createdAt.getTime() - a.createdAt.getTime();
      });
  }

  updateSavedCard(id: string, updates: Partial<SavedCard>): SavedCard | undefined {
    const card = this.savedCards.get(id);
    if (card) {
      const updated = { ...card, ...updates, updatedAt: new Date() };
      this.savedCards.set(id, updated);
      return updated;
    }
    return undefined;
  }

  deleteSavedCard(id: string): boolean {
    return this.savedCards.delete(id);
  }

  // Set a card as default and unset others for the same user
  setDefaultCard(cardId: string): boolean {
    const card = this.savedCards.get(cardId);
    if (!card) return false;

    // Unset default for all other cards of this user
    Array.from(this.savedCards.values())
      .filter(c => c.userId === card.userId && c.id !== cardId)
      .forEach(c => {
        this.savedCards.set(c.id, { ...c, isDefault: false, updatedAt: new Date() });
      });

    // Set this card as default
    this.savedCards.set(cardId, { ...card, isDefault: true, updatedAt: new Date() });
    return true;
  }

  // Product operations
  findProductById(id: string): Product | undefined {
    return this.products.get(id);
  }

  findAllProducts(): Product[] {
    return Array.from(this.products.values());
  }

  createProduct(product: Product): Product {
    this.products.set(product.id, product);
    return product;
  }
}
