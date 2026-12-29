import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { isUniqueViolation } from '../../common/database-errors';
import { TenantRepository } from '../../common/tenancy/tenant-repository';
import { BusinessContext } from '../businesses/business-context';
import { Category } from './category.entity';
import { Product } from './product.entity';

export interface CategoryView {
  id: string;
  name: string;
  productCount: number;
}

const NOT_FOUND = 'Categoría no encontrada';
const DUPLICATE = 'Ya tienes una categoría con ese nombre';

/** Categorías del negocio activo. Todo pasa por `TenantRepository`: otro negocio no existe aquí. */
@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
  ) {}

  private scoped(context: BusinessContext) {
    return new TenantRepository(this.categories, context.businessId);
  }

  async list(context: BusinessContext): Promise<CategoryView[]> {
    const rows = await this.scoped(context).find({ order: { name: 'ASC' } });
    const counts: { categoryId: string; total: string }[] = await this.products
      .createQueryBuilder('p')
      .select('p.category_id', 'categoryId')
      .addSelect('COUNT(*)', 'total')
      .where('p.business_id = :businessId', { businessId: context.businessId })
      .andWhere('p.category_id IS NOT NULL')
      .groupBy('p.category_id')
      .getRawMany();
    const byCategory = new Map(
      counts.map((c) => [c.categoryId, Number(c.total)]),
    );
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      productCount: byCategory.get(c.id) ?? 0,
    }));
  }

  async create(context: BusinessContext, name: string): Promise<CategoryView> {
    await this.assertFree(context, name);
    const repo = this.scoped(context);
    try {
      const saved = await repo.save(repo.create({ name }));
      return { id: saved.id, name: saved.name, productCount: 0 };
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(DUPLICATE);
      throw error;
    }
  }

  async rename(
    context: BusinessContext,
    id: string,
    name: string,
  ): Promise<CategoryView> {
    const repo = this.scoped(context);
    const category = await repo.findById(id);
    if (!category) throw new NotFoundException(NOT_FOUND);
    await this.assertFree(context, name, id);
    category.name = name;
    try {
      await repo.save(category);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(DUPLICATE);
      throw error;
    }
    const productCount = await this.products.count({
      where: { businessId: context.businessId, categoryId: id },
    });
    return { id, name, productCount };
  }

  /** Borra la categoría; sus productos no se borran, quedan sin categoría. */
  async remove(context: BusinessContext, id: string): Promise<void> {
    const repo = this.scoped(context);
    if (!(await repo.findById(id))) throw new NotFoundException(NOT_FOUND);
    await this.products.update(
      { businessId: context.businessId, categoryId: id },
      { categoryId: null },
    );
    await repo.remove(id);
  }

  /** Mismo nombre sin importar mayúsculas: "bebidas" y "Bebidas" son la misma categoría. */
  private async assertFree(
    context: BusinessContext,
    name: string,
    exceptId?: string,
  ): Promise<void> {
    const clash = await this.scoped(context).find({
      where: { name: ILike(name.replace(/[\\%_]/g, '\\$&')) },
    });
    if (clash.some((c) => c.id !== exceptId)) {
      throw new ConflictException(DUPLICATE);
    }
  }
}
