import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantEntity } from '../../common/tenancy/tenant.entity';
import { Business } from '../businesses/business.entity';
import { moneyTransformer, Product } from './product.entity';

/** Presentación vendible de un producto; sus precios pueden heredar los del producto. */
@Entity('product_variants')
@Index('idx_product_variants_business_product', ['businessId', 'productId'])
@Index('uq_product_variants_business_sku', ['businessId', 'sku'], {
  unique: true,
  where: '"deleted_at" IS NULL AND "sku" IS NOT NULL',
})
@Index('uq_product_variants_business_barcode', ['businessId', 'barcode'], {
  unique: true,
  where: '"deleted_at" IS NULL AND "barcode" IS NOT NULL',
})
export class ProductVariant extends TenantEntity {
  @Column({ type: 'uuid', name: 'product_id' })
  productId!: string;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 60, nullable: true })
  sku!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  barcode!: string | null;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: moneyTransformer,
  })
  price!: number | null;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    nullable: true,
    transformer: moneyTransformer,
  })
  cost!: number | null;

  @Column({ type: 'integer', name: 'min_stock', default: 0 })
  minStock!: number;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive!: boolean;

  @ManyToOne(() => Business, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'business_id',
    foreignKeyConstraintName: 'fk_product_variants_business',
  })
  business?: Business;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'product_id',
    foreignKeyConstraintName: 'fk_product_variants_product',
  })
  product?: Product;
}
