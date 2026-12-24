import { Column } from 'typeorm';
import { BaseEntity } from '../base.entity';

/**
 * Base de todo recurso comercial (productos, ventas, clientes…): pertenece a un solo negocio.
 * Cada entidad concreta declara su relación con `Business` y un índice que empiece por
 * `business_id`, porque casi toda consulta filtra por él.
 */
export abstract class TenantEntity extends BaseEntity {
  @Column({ type: 'uuid', name: 'business_id' })
  businessId!: string;
}
