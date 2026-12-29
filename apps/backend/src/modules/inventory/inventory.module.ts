import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { Category } from './category.entity';
import { Product } from './product.entity';

/** Catálogo del negocio: categorías y productos (luego variantes y movimientos de stock). */
@Module({
  imports: [
    AuthModule,
    BusinessesModule,
    TypeOrmModule.forFeature([Category, Product]),
  ],
  controllers: [CategoriesController],
  providers: [CategoriesService],
})
export class InventoryModule {}
