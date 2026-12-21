import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/base.entity';
import { Business } from './business.entity';
import { User } from '../users/user.entity';

export enum BusinessRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  EMPLOYEE = 'EMPLOYEE',
}

@Entity('business_memberships')
@Index('uq_membership_user_business', ['userId', 'businessId'], {
  unique: true,
})
export class BusinessMembership extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @Index('idx_membership_business')
  @Column({ type: 'uuid', name: 'business_id' })
  businessId!: string;

  @Column({ type: 'enum', enum: BusinessRole, default: BusinessRole.EMPLOYEE })
  role!: BusinessRole;

  @ManyToOne(() => User, (u) => u.memberships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @ManyToOne(() => Business, (b) => b.memberships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'business_id' })
  business?: Business;
}
