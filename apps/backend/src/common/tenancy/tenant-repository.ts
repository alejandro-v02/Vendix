import { NotFoundException } from '@nestjs/common';
import {
  DeepPartial,
  FindManyOptions,
  FindOneOptions,
  FindOptionsWhere,
  Repository,
} from 'typeorm';
import { TenantEntity } from './tenant.entity';

type ScopedFindOptions<T> = Omit<FindManyOptions<T>, 'where'> & {
  where?: FindOptionsWhere<T>;
};

/**
 * Repositorio atado a un negocio: toda lectura, creación y borrado queda limitada a su
 * `business_id`, sin que quien lo usa tenga que acordarse. Un id de otro negocio simplemente
 * no existe para él, y no se puede guardar un registro con el `business_id` de otro.
 *
 * Los servicios lo crean por petición con el negocio que validó `BusinessContextGuard`:
 * `new TenantRepository(this.products, business.businessId)`.
 */
export class TenantRepository<T extends TenantEntity> {
  constructor(
    private readonly repository: Repository<T>,
    readonly businessId: string,
  ) {
    if (!businessId) {
      throw new Error('TenantRepository necesita el id del negocio');
    }
  }

  /** El `business_id` va al final: ningún filtro del llamador puede reemplazarlo. */
  private scope(where: FindOptionsWhere<T> = {}): FindOptionsWhere<T> {
    return { ...where, businessId: this.businessId };
  }

  find(options: ScopedFindOptions<T> = {}): Promise<T[]> {
    return this.repository.find({
      ...options,
      where: this.scope(options.where),
    });
  }

  findAndCount(options: ScopedFindOptions<T> = {}): Promise<[T[], number]> {
    return this.repository.findAndCount({
      ...options,
      where: this.scope(options.where),
    });
  }

  findById(id: string, lock?: FindOneOptions<T>['lock']): Promise<T | null> {
    return this.repository.findOne({
      where: this.scope({ id } as FindOptionsWhere<T>),
      ...(lock ? { lock } : {}),
    });
  }

  count(where?: FindOptionsWhere<T>): Promise<number> {
    return this.repository.count({ where: this.scope(where) });
  }

  create(data: DeepPartial<T>): T {
    return this.repository.create({
      ...data,
      businessId: this.businessId,
    } as DeepPartial<T>);
  }

  /**
   * Guarda un registro nuevo o actualiza uno propio. Si trae un id que no es de este negocio
   * responde como si no existiera, en vez de pisar el registro de otro negocio.
   */
  async save(entity: T): Promise<T> {
    if (entity.id && !(await this.findById(entity.id))) {
      throw new NotFoundException('Registro no encontrado');
    }
    entity.businessId = this.businessId;
    return this.repository.save(entity);
  }

  /** Borrado lógico. Devuelve `false` si no había nada propio con ese id. */
  async remove(id: string): Promise<boolean> {
    const result = await this.repository.softDelete(
      this.scope({ id } as FindOptionsWhere<T>),
    );
    return (result.affected ?? 0) > 0;
  }
}
