import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/base.entity';
import { BusinessMembership } from './business-membership.entity';

@Entity('businesses')
export class Business extends BaseEntity {
  @Column({ type: 'varchar', length: 150 })
  name!: string;

  /** Identificador público para la tienda: vendix.com.co/tienda/<slug> */
  @Index('uq_businesses_slug', { unique: true, where: '"deleted_at" IS NULL' })
  @Column({ type: 'varchar', length: 80 })
  slug!: string;

  @Column({ type: 'char', length: 3, default: 'COP' })
  currency!: string;

  @Column({ type: 'varchar', length: 60, default: 'America/Bogota' })
  timezone!: string;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive!: boolean;

  @OneToMany(() => BusinessMembership, (m) => m.business)
  memberships?: BusinessMembership[];
}
