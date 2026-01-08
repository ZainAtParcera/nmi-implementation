import { User } from '../entities/user.entity';
import { SavedCard } from '../entities/saved-card.entity';
import { Product } from '../entities/product.entity';
export declare class InMemoryRepository {
    private users;
    private savedCards;
    private products;
    constructor();
    private seedProducts;
    createUser(user: User): User;
    findUserById(id: string): User | undefined;
    updateUser(id: string, updates: Partial<User>): User | undefined;
    findUserByVaultId(vaultId: string): User | undefined;
    createSavedCard(card: SavedCard): SavedCard;
    findSavedCardById(id: string): SavedCard | undefined;
    findSavedCardsByUserId(userId: string): SavedCard[];
    updateSavedCard(id: string, updates: Partial<SavedCard>): SavedCard | undefined;
    deleteSavedCard(id: string): boolean;
    setDefaultCard(cardId: string): boolean;
    findProductById(id: string): Product | undefined;
    findAllProducts(): Product[];
    createProduct(product: Product): Product;
}
