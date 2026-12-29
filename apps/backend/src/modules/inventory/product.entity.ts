import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantEntity } from '../../common/tenancy/tenant.entity';
import { Business } from '../businesses/business.entity';
import { Category } from './category.entity';

/** Postgres devuelve `numeric` como texto; en la API el dinero viaja como número. */
export const moneyTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) =>
    value === null || value === undefined ? value : Number(value),
};

/** Lo que el negocio vende. El stock no vive aquí: saldrá de los movimientos de inventario. */
@Entity('products')
@Index('idx_products_business_name', ['businessId', 'name'])
export class Product extends TenantEntity {
  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description!: string | null;

  @Column({ type: 'uuid', name: 'category_id', nullable: true })
  categoryId!: string | null;

  /** Precio de venta en la moneda del negocio. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: moneyTransformer,
  })
  price!: number;

  /** Costo de compra: solo lo ven quienes tienen el permiso `costs.view`. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: moneyTransformer,
  })
  cost!: number;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive!: boolean;

  @ManyToOne(() => Business, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'business_id' })
  business?: Business;

  @ManyToOne(() => Category, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category?: Category | null;
}
