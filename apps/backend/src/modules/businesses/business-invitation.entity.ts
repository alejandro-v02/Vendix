import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { BusinessRole } from './business-membership.entity';
import { Business } from './business.entity';

/**
 * Invitación a un negocio para alguien que aún no tiene cuenta. El token viaja por correo y solo
 * se guarda su huella (SHA-256); quien lo abre debe tener una cuenta con ese mismo correo.
 */
@Entity('business_invitations')
export class BusinessInvitation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_invitation_business')
  @Column({ type: 'uuid', name: 'business_id' })
  businessId!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({
    type: 'enum',
    enum: BusinessRole,
    enumName: 'business_memberships_role_enum',
  })
  role!: BusinessRole;

  @Index('uq_invitation_hash', { unique: true })
  @Column({ type: 'char', length: 64, name: 'token_hash' })
  tokenHash!: string;

  @Column({ type: 'uuid', name: 'invited_by' })
  invitedBy!: string;

  @Column({ type: 'timestamptz', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'timestamptz', name: 'accepted_at', nullable: true })
  acceptedAt!: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Business, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'business_id' })
  business?: Business;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invited_by' })
  inviter?: User;
}
