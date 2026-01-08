import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';
import { InMemoryRepository } from './repositories/in-memory.repository';
import { User } from './entities/user.entity';
import { SavedCard } from './entities/saved-card.entity';

@Injectable()
export class PaymentService {
  private readonly nmiSecurityKey: string;
  private readonly nmiApiUrl: string;

  constructor(private readonly repository: InMemoryRepository) {
    this.nmiSecurityKey = process.env.NMI_SECURITY_KEY || '';
    this.nmiApiUrl = process.env.NMI_API_URL || 'https://secure.networkmerchants.com/api/transact.php';
    
    if (!this.nmiSecurityKey) {
      console.warn('⚠️  Warning: NMI_SECURITY_KEY not set in environment variables');
    } else {
      console.log('✅ NMI Payment Gateway configured');
    }
  }

  async processPayment(token: string, productId: string, userId: string = 'default_user') {
    try {
      // Fetch product details
      const product = this.repository.findProductById(productId);
      if (!product) {
        throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
      }

      // Get or create user
      let user = this.repository.findUserById(userId);
      if (!user) {
        user = this.repository.createUser(new User({ id: userId }));
      }

      // Generate unique orderid
      const orderid = this.generateOrderId(userId, productId);

      // Build the NMI API request parameters with customer vault
      const params = new URLSearchParams({
        security_key: this.nmiSecurityKey,
        payment_token: token,
        amount: product.price.toFixed(2),
        type: 'sale',
        customer_vault: 'add_customer', // Add customer to vault
        orderid: orderid, // CRITICAL: Prevents duplicate errors
      });

      console.log('🔄 Processing payment with NMI...');
      console.log('💵 Amount:', product.price);
      console.log('🛍️  Product:', product.name);
      console.log('🎟️  Token:', token);
      console.log('📋 Order ID:', orderid);
      console.log('💾 Customer Vault: Enabled');

      // Send request to NMI
      const response = await axios.post(this.nmiApiUrl, params.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      // Parse the response (NMI returns URL-encoded data)
      const result = this.parseNMIResponse(response.data);
      
      console.log('📋 NMI Response:', result);

      // response=1 → success
      if (result.response === '1') {
        console.log(`✅ Payment successful! Transaction ID: ${result.transactionid}`);
        
        // Extract customer vault ID if available
        const customerVaultId = result.customer_vault_id;
        if (customerVaultId) {
          console.log(`🔐 Customer Vault ID: ${customerVaultId}`);
          
          // Update user with vault ID
          user = this.repository.updateUser(userId, { customerVaultId });
          
          // Extract and store card details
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
      // response=2 → declined
      else if (result.response === '2') {
        console.log(`❌ Payment declined: ${result.responsetext}`);
        return {
          success: false,
          message: result.responsetext || 'Payment declined',
          response: result,
        };
      } 
      // response=3 → error
      else if (result.response === '3') {
        console.log(`⚠️ Payment error: ${result.responsetext}`);
        return {
          success: false,
          message: result.responsetext || 'Payment error',
          response: result,
        };
      }
      // Unknown response
      else {
        return {
          success: false,
          message: result.responsetext || 'Unknown payment response',
          response: result,
        };
      }
    } catch (error) {
      console.error('❌ NMI API Error:', error.message);
      
      // For development, return a mock success response if NMI credentials aren't set
      if (!this.nmiSecurityKey || this.nmiSecurityKey === 'your_security_key_here') {
        const mockTransactionId = 'DEV-' + Date.now();
        const mockVaultId = 'VAULT-' + Date.now();
        console.log(`🧪 Development mode: Mock transaction ${mockTransactionId}`);
        
        // Get or create user
        let user = this.repository.findUserById(userId);
        if (!user) {
          user = this.repository.createUser(new User({ id: userId, customerVaultId: mockVaultId }));
        } else {
          user = this.repository.updateUser(userId, { customerVaultId: mockVaultId });
        }
        
        // Store mock card details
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
      
      throw new HttpException(
        'Failed to process payment',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  async chargeVault(savedCardId: string, productId: string, userId: string = 'default_user') {
    try {
      // Fetch saved card
      const savedCard = this.repository.findSavedCardById(savedCardId);
      if (!savedCard) {
        throw new HttpException('Saved card not found', HttpStatus.NOT_FOUND);
      }

      // Verify card belongs to user
      if (savedCard.userId !== userId) {
        throw new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);
      }

      // Fetch product details
      const product = this.repository.findProductById(productId);
      if (!product) {
        throw new HttpException('Product not found', HttpStatus.NOT_FOUND);
      }

      // Generate unique orderid - CRITICAL
      const orderid = this.generateOrderId(userId, productId);

      // Build the NMI API request parameters for vault charge
      const params = new URLSearchParams({
        security_key: this.nmiSecurityKey,
        customer_vault_id: savedCard.customerVaultId,
        amount: product.price.toFixed(2),
        type: 'sale',
        orderid: orderid, // CRITICAL: Prevents duplicate errors
      });

      console.log('🔄 Charging customer vault...');
      console.log('💵 Amount:', product.price);
      console.log('🛍️  Product:', product.name);
      console.log('🔐 Vault ID:', savedCard.customerVaultId);
      console.log('📋 Order ID:', orderid);

      // Send request to NMI
      const response = await axios.post(this.nmiApiUrl, params.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      // Parse the response (NMI returns URL-encoded data)
      const result = this.parseNMIResponse(response.data);
      
      console.log('📋 NMI Response:', result);

      // response=1 → success
      if (result.response === '1') {
        console.log(`✅ Vault charge successful! Transaction ID: ${result.transactionid}`);
        return {
          success: true,
          transactionId: result.transactionid,
          message: 'Vault payment processed successfully',
          response: result,
        };
      } 
      // response=2 → declined
      else if (result.response === '2') {
        console.log(`❌ Vault charge declined: ${result.responsetext}`);
        return {
          success: false,
          message: result.responsetext || 'Payment declined',
          response: result,
        };
      } 
      // response=3 → error
      else if (result.response === '3') {
        console.log(`⚠️ Vault charge error: ${result.responsetext}`);
        return {
          success: false,
          message: result.responsetext || 'Payment error',
          response: result,
        };
      }
      // Unknown response
      else {
        return {
          success: false,
          message: result.responsetext || 'Unknown payment response',
          response: result,
        };
      }
    } catch (error) {
      console.error('❌ NMI Vault API Error:', error.message);
      
      // For development, return a mock success response if NMI credentials aren't set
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
      
      throw new HttpException(
        'Failed to process vault payment',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  private parseNMIResponse(data: string): any {
    const params = new URLSearchParams(data);
    const result: any = {};
    
    for (const [key, value] of params.entries()) {
      result[key] = value;
    }
    
    return result;
  }

  private generateOrderId(userId: string, productId: string): string {
    const timestamp = Date.now();
    return `pay_${userId}_${productId}_${timestamp}`;
  }

  private async storeCardDetails(userId: string, customerVaultId: string, nmiResponse: any, isDefault: boolean = false) {
    // Extract card details from NMI response
    const ccNumber = nmiResponse.cc_number || '';
    const last4 = ccNumber.slice(-4);
    const brand = this.mapCardType(nmiResponse.cc_type || 'unknown');
    const expiry = this.formatExpiry(nmiResponse.cc_exp || '');

    // Create saved card
    const cardId = `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const savedCard = new SavedCard({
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

  private mapCardType(ccType: string): string {
    const typeMap: { [key: string]: string } = {
      'visa': 'Visa',
      'mastercard': 'Mastercard',
      'amex': 'American Express',
      'discover': 'Discover',
      'diners': 'Diners Club',
      'jcb': 'JCB',
    };
    return typeMap[ccType.toLowerCase()] || ccType;
  }

  private formatExpiry(exp: string): string {
    // NMI returns MMYY format, convert to MM/YY
    if (exp.length === 4) {
      return `${exp.substr(0, 2)}/${exp.substr(2, 2)}`;
    }
    return exp;
  }

  async getSavedCards(userId: string = 'default_user') {
    return this.repository.findSavedCardsByUserId(userId);
  }

  async addCard(token: string, userId: string = 'default_user') {
    try {
      // Get user
      let user = this.repository.findUserById(userId);
      if (!user) {
        user = this.repository.createUser(new User({ id: userId }));
      }

      // If user already has a vault ID, add card to existing vault
      if (user.customerVaultId) {
        return await this.addCardToExistingVault(user.customerVaultId, token, userId);
      }

      // Otherwise, create a new vault with card
      return await this.createVaultWithCard(token, userId);
    } catch (error) {
      console.error('❌ Add Card Error:', error.message);
      
      if (!this.nmiSecurityKey || this.nmiSecurityKey === 'your_security_key_here') {
        // Development mode
        const mockVaultId = 'VAULT-' + Date.now();
        let user = this.repository.findUserById(userId);
        if (!user) {
          user = this.repository.createUser(new User({ id: userId, customerVaultId: mockVaultId }));
        } else if (!user.customerVaultId) {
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
      
      throw new HttpException(
        'Failed to add card',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  private async addCardToExistingVault(customerVaultId: string, token: string, userId: string) {
    // Use NMI's update_customer API to add another card
    const params = new URLSearchParams({
      security_key: this.nmiSecurityKey,
      customer_vault_id: customerVaultId,
      payment_token: token,
      customer_vault: 'update_customer',
    });

    console.log('🔄 Adding card to existing vault...');
    console.log('🔐 Vault ID:', customerVaultId);

    const response = await axios.post(this.nmiApiUrl, params.toString(), {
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
    } else {
      return {
        success: false,
        message: result.responsetext || 'Failed to add card',
      };
    }
  }

  private async createVaultWithCard(token: string, userId: string) {
    // Perform a $0 auth to create vault without charging
    const params = new URLSearchParams({
      security_key: this.nmiSecurityKey,
      payment_token: token,
      amount: '0.00',
      type: 'validate', // validate creates vault without charging
      customer_vault: 'add_customer',
    });

    console.log('🔄 Creating new vault with card...');

    const response = await axios.post(this.nmiApiUrl, params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    const result = this.parseNMIResponse(response.data);
    console.log('📋 NMI Response:', result);

    if (result.response === '1' && result.customer_vault_id) {
      const customerVaultId = result.customer_vault_id;
      
      // Update user with vault ID
      this.repository.updateUser(userId, { customerVaultId });
      
      const savedCard = await this.storeCardDetails(userId, customerVaultId, result, true);
      console.log('✅ Vault created with card');
      
      return {
        success: true,
        savedCard,
        customerVaultId,
        message: 'Card added successfully',
      };
    } else {
      return {
        success: false,
        message: result.responsetext || 'Failed to add card',
      };
    }
  }

  async getProducts() {
    return this.repository.findAllProducts();
  }
}
