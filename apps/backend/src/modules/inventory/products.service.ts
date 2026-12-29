import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { TenantRepository } from '../../common/tenancy/tenant-repository';
import { BusinessContext } from '../businesses/business-context';
import { can, Permission } from '../businesses/permissions';
import { Category } from './category.entity';
import {
  CreateProductDto,
  ListProductsQuery,
  UpdateProductDto,
} from './dto/product.dto';
import { Product } from './product.entity';

/** Un producto tal como lo ve quien pregunta: el costo solo llega a quien puede verlo. */
export interface ProductView {
  id: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  price: number;
  cost?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductPage {
  items: ProductView[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

const NOT_FOUND = 'Producto no encontrado';
const DEFAULT_LIMIT = 12;

/** Productos del negocio activo. Todo pasa por `TenantRepository`. */
@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  private scoped(context: BusinessContext) {
    return new TenantRepository(this.products, context.businessId);
  }

  private view(context: BusinessContext, p: Product): ProductView {
    const view: ProductView = {
      id: p.id,
      name: p.name,
      description: p.description,
      categoryId: p.categoryId,
      price: p.price,
      isActive: p.isActive,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
    if (can(context.role, Permission.CostsView)) view.cost = p.cost;
    return view;
  }

  async list(
    context: BusinessContext,
    query: ListProductsQuery,
  ): Promise<ProductPage> {
    const page = query.page ?? 1;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const search = query.search?.replace(/[\\%_]/g, '\\$&');
    const [rows, total] = await this.products.findAndCount({
      where: {
        businessId: context.businessId,
        ...(search ? { name: ILike(`%${search}%`) } : {}),
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(query.active === undefined ? {} : { isActive: query.active }),
      },
      order: { name: 'ASC', id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return {
      items: rows.map((p) => this.view(context, p)),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async get(context: BusinessContext, id: string): Promise<ProductView> {
    const product = await this.scoped(context).findById(id);
    if (!product) throw new NotFoundException(NOT_FOUND);
    return this.view(context, product);
  }

  async create(
    context: BusinessContext,
    dto: CreateProductDto,
  ): Promise<ProductView> {
    this.assertCanSetCost(context, dto.cost);
    await this.assertCategory(context, dto.categoryId);
    const repo = this.scoped(context);
    const saved = await repo.save(
      repo.create({
        name: dto.name,
        description: dto.description ?? null,
        categoryId: dto.categoryId ?? null,
        price: dto.price,
        cost: dto.cost ?? 0,
        isActive: dto.isActive ?? true,
      }),
    );
    return this.view(context, saved);
  }

  async update(
    context: BusinessContext,
    id: string,
    dto: UpdateProductDto,
  ): Promise<ProductView> {
    this.assertCanSetCost(context, dto.cost);
    const repo = this.scoped(context);
    const product = await repo.findById(id);
    if (!product) throw new NotFoundException(NOT_FOUND);
    if (dto.categoryId !== undefined) {
      await this.assertCategory(context, dto.categoryId);
    }
    if (dto.name !== undefined) product.name = dto.name;
    if (dto.description !== undefined) product.description = dto.description;
    if (dto.categoryId !== undefined) product.categoryId = dto.categoryId;
    if (dto.price !== undefined) product.price = dto.price;
    if (dto.cost !== undefined) product.cost = dto.cost;
    if (dto.isActive !== undefined) product.isActive = dto.isActive;
    return this.view(context, await repo.save(product));
  }

  async remove(context: BusinessContext, id: string): Promise<void> {
    if (!(await this.scoped(context).remove(id))) {
      throw new NotFoundException(NOT_FOUND);
    }
  }

  /** El costo es información sensible: quien no puede verlo tampoco puede fijarlo. */
  private assertCanSetCost(context: BusinessContext, cost?: number) {
    if (cost !== undefined && !can(context.role, Permission.CostsView)) {
      throw new ForbiddenException('Tu rol no puede ver ni cambiar los costos');
    }
  }

  /** La categoría debe existir en este negocio; la de otro negocio no cuenta. */
  private async assertCategory(
    context: BusinessContext,
    categoryId?: string | null,
  ) {
    if (!categoryId) return;
    const category = await new TenantRepository(
      this.categories,
      context.businessId,
    ).findById(categoryId);
    if (!category) throw new BadRequestException('La categoría no existe');
  }
}
