import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { Category } from './category.entity';
import { Product } from './product.entity';
import { ProductVariant } from './product-variant.entity';
import { InventoryMovement } from './inventory-movement.entity';
import { InventoryMovementsController } from './inventory-movements.controller';
import { InventoryMovementsService } from './inventory-movements.service';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import {
  ProductVariantsController,
  VariantLookupController,
} from './product-variants.controller';
import { ProductVariantsService } from './product-variants.service';

/** Catálogo del negocio: categorías y productos (luego variantes y movimientos de stock). */
@Module({
  imports: [
    AuthModule,
    BusinessesModule,
    TypeOrmModule.forFeature([
      Category,
      Product,
      ProductVariant,
      InventoryMovement,
    ]),
  ],
  controllers: [
    CategoriesController,
    ProductsController,
    ProductVariantsController,
    VariantLookupController,
    InventoryMovementsController,
  ],
  providers: [
    CategoriesService,
    ProductsService,
    ProductVariantsService,
    InventoryMovementsService,
  ],
})
export class InventoryModule {}
