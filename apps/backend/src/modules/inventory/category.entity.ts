import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { TenantEntity } from '../../common/tenancy/tenant.entity';
import { Business } from '../businesses/business.entity';

/** Agrupa los productos de un negocio (Bebidas, Aseo…). El nombre es único dentro del negocio. */
@Entity('categories')
@Index('uq_categories_business_name', ['businessId', 'name'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
export class Category extends TenantEntity {
  @Column({ type: 'varchar', length: 80 })
  name!: string;

  @ManyToOne(() => Business, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'business_id' })
  business?: Business;
}
