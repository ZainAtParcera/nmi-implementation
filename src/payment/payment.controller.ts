import { Controller, Post, Get, Body, HttpException, HttpStatus, Query } from '@nestjs/common';
import { PaymentService } from './payment.service';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('charge')
  async charge(@Body() body: { token: string; productId: string; userId?: string }) {
    try {
      const { token, productId, userId = 'default_user' } = body;
      
      if (!token) {
        throw new HttpException('Payment token is required', HttpStatus.BAD_REQUEST);
      }

      if (!productId) {
        throw new HttpException('Product ID is required', HttpStatus.BAD_REQUEST);
      }

      const result = await this.paymentService.processPayment(token, productId, userId);
      return result;
    } catch (error) {
      console.error('Payment error:', error.message);
      
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        error.message || 'Payment processing failed',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('charge-vault')
  async chargeVault(@Body() body: { savedCardId: string; productId: string; userId?: string }) {
    try {
      const { savedCardId, productId, userId = 'default_user' } = body;
      
      if (!savedCardId) {
        throw new HttpException('Saved card ID is required', HttpStatus.BAD_REQUEST);
      }

      if (!productId) {
        throw new HttpException('Product ID is required', HttpStatus.BAD_REQUEST);
      }

      const result = await this.paymentService.chargeVault(savedCardId, productId, userId);
      return result;
    } catch (error) {
      console.error('Vault charge error:', error.message);
      
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        error.message || 'Vault payment processing failed',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('saved-cards')
  async getSavedCards(@Query('userId') userId: string = 'default_user') {
    try {
      const cards = await this.paymentService.getSavedCards(userId);
      return cards;
    } catch (error) {
      console.error('Get saved cards error:', error.message);
      throw new HttpException(
        'Failed to retrieve saved cards',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('add-card')
  async addCard(@Body() body: { token: string; userId?: string }) {
    try {
      const { token, userId = 'default_user' } = body;
      
      if (!token) {
        throw new HttpException('Payment token is required', HttpStatus.BAD_REQUEST);
      }

      const result = await this.paymentService.addCard(token, userId);
      return result;
    } catch (error) {
      console.error('Add card error:', error.message);
      
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        error.message || 'Failed to add card',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('products')
  async getProducts() {
    try {
      const products = await this.paymentService.getProducts();
      return products;
    } catch (error) {
      console.error('Get products error:', error.message);
      throw new HttpException(
        'Failed to retrieve products',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
}
