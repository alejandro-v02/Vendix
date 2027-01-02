import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { TenantEntity } from '../../common/tenancy/tenant.entity';
import { Business } from '../businesses/business.entity';
import { User } from '../users/user.entity';
import { ProductVariant } from './product-variant.entity';

export enum InventoryMovementType {
  INITIAL = 'INITIAL',
  PURCHASE = 'PURCHASE',
  SALE = 'SALE',
  RETURN = 'RETURN',
  ADJUSTMENT = 'ADJUSTMENT',
}

@Entity('inventory_movements')
@Index('idx_inventory_movements_business_variant_created', [
  'businessId',
  'variantId',
  'createdAt',
])
@Check('ck_inventory_movements_quantity_nonzero', '"quantity" <> 0')
@Check(
  'ck_inventory_movements_quantity_sign',
  `("type" IN ('INITIAL', 'PURCHASE', 'RETURN') AND "quantity" > 0)
   OR ("type" = 'SALE' AND "quantity" < 0)
   OR "type" = 'ADJUSTMENT'`,
)
@Check(
  'ck_inventory_movements_adjustment_reason',
  `"type" <> 'ADJUSTMENT' OR ("reason" IS NOT NULL AND length(btrim("reason")) > 0)`,
)
export class InventoryMovement extends TenantEntity {
  @Column({ type: 'uuid', name: 'variant_id' })
  variantId!: string;

  @Column({ type: 'enum', enum: InventoryMovementType })
  type!: InventoryMovementType;

  @Column({ type: 'integer' })
  quantity!: number;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    name: 'unit_cost',
    nullable: true,
  })
  unitCost!: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  reason!: string | null;

  @Column({ type: 'uuid', name: 'created_by' })
  createdBy!: string;

  @ManyToOne(() => Business, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'business_id',
    foreignKeyConstraintName: 'fk_inventory_movements_business',
  })
  business?: Business;

  @ManyToOne(() => ProductVariant, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'variant_id',
    foreignKeyConstraintName: 'fk_inventory_movements_variant',
  })
  variant?: ProductVariant;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'created_by',
    foreignKeyConstraintName: 'fk_inventory_movements_created_by',
  })
  user?: User;
}
