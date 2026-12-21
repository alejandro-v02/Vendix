import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/base.entity';
import { BusinessMembership } from '../businesses/business-membership.entity';

@Entity('users')
export class User extends BaseEntity {
  @Index('uq_users_email', { unique: true, where: '"deleted_at" IS NULL' })
  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({
    type: 'varchar',
    length: 255,
    name: 'password_hash',
    select: false,
  })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 120, name: 'full_name' })
  fullName!: string;

  @Column({ type: 'boolean', name: 'email_verified', default: false })
  emailVerified!: boolean;

  @Column({ type: 'boolean', name: 'is_platform_admin', default: false })
  isPlatformAdmin!: boolean;

  @OneToMany(() => BusinessMembership, (m) => m.user)
  memberships?: BusinessMembership[];
}
