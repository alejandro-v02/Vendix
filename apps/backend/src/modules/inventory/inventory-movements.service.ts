import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { TenantRepository } from '../../common/tenancy/tenant-repository';
import { BusinessContext } from '../businesses/business-context';
import { can, Permission } from '../businesses/permissions';
import {
  InventoryMovement,
  InventoryMovementType,
} from './inventory-movement.entity';
import {
  CreateInventoryMovementDto,
  ListInventoryMovementsQuery,
} from './dto/inventory-movement.dto';
import { movementQuantityError } from './inventory-movement.rules';
import { ProductVariant } from './product-variant.entity';
import { Product } from './product.entity';

const VARIANT_NOT_FOUND = 'Variante no encontrada';
const INSUFFICIENT_STOCK = 'No hay stock suficiente';
const DEFAULT_LIMIT = 12;

export interface InventoryMovementView {
  id: string;
  variantId: string;
  productName: string;
  variantName: string;
  type: InventoryMovementType;
  quantity: number;
  unitCost?: number;
  reason: string | null;
  createdBy: string;
  createdByName: string | null;
  createdAt: Date;
  stock: number;
}

export interface InventoryMovementPage {
  items: InventoryMovementView[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export type InventoryMovementInput = Pick<
  CreateInventoryMovementDto,
  'variantId' | 'type' | 'quantity' | 'unitCost' | 'reason'
>;

@Injectable()
export class InventoryMovementsService {
  constructor(
    @InjectRepository(InventoryMovement)
    private readonly movements: Repository<InventoryMovement>,
    @InjectRepository(ProductVariant)
    private readonly variants: Repository<ProductVariant>,
    private readonly dataSource: DataSource,
  ) {}

  async record(
    context: BusinessContext,
    userId: string,
    dto: InventoryMovementInput,
  ): Promise<InventoryMovementView> {
    return this.dataSource.transaction((manager) =>
      this.recordWithManager(manager, context, userId, dto),
    );
  }

  async recordWithManager(
    manager: EntityManager,
    context: BusinessContext,
    userId: string,
    dto: InventoryMovementInput,
  ): Promise<InventoryMovementView> {
    this.assertValidMovement(context, dto);

    const scopedVariants = new TenantRepository(
      manager.getRepository(ProductVariant),
      context.businessId,
    );
    const visibleVariant = await scopedVariants.findById(dto.variantId);
    if (!visibleVariant) throw new NotFoundException(VARIANT_NOT_FOUND);

    const scopedProducts = new TenantRepository(
      manager.getRepository(Product),
      context.businessId,
    );
    const product = await scopedProducts.findById(visibleVariant.productId, {
      mode: 'pessimistic_write',
    });
    if (!product) throw new NotFoundException(VARIANT_NOT_FOUND);

    const variant = await scopedVariants.findById(dto.variantId, {
      mode: 'pessimistic_write',
    });
    if (!variant || variant.productId !== product.id) {
      throw new NotFoundException(VARIANT_NOT_FOUND);
    }

    const movements = manager.getRepository(InventoryMovement);
    const currentStock = await movements
      .createQueryBuilder('movement')
      .select('COALESCE(SUM(movement.quantity), 0)', 'stock')
      .where('movement.business_id = :businessId', {
        businessId: context.businessId,
      })
      .andWhere('movement.variant_id = :variantId', {
        variantId: variant.id,
      })
      .andWhere('movement.deleted_at IS NULL')
      .getRawOne<{ stock: string }>()
      .then((row) => Number(row?.stock ?? 0));

    const nextStock = currentStock + dto.quantity;
    if (nextStock < 0) throw new ConflictException(INSUFFICIENT_STOCK);

    const movementRepo = new TenantRepository(movements, context.businessId);
    const movement = await movementRepo.save(
      movementRepo.create({
        variantId: variant.id,
        type: dto.type,
        quantity: dto.quantity,
        unitCost: dto.unitCost === undefined ? null : String(dto.unitCost),
        reason: dto.reason?.trim() || null,
        createdBy: userId,
      }),
    );
    return this.toView(
      context,
      movement,
      product.name,
      variant.name,
      nextStock,
    );
  }

  async list(
    context: BusinessContext,
    query: ListInventoryMovementsQuery,
  ): Promise<InventoryMovementPage> {
    const page = query.page ?? 1;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const qb = this.movements
      .createQueryBuilder('movement')
      .innerJoinAndSelect(
        'movement.variant',
        'variant',
        'variant.business_id = movement.business_id AND variant.deleted_at IS NULL',
      )
      .innerJoinAndSelect(
        'variant.product',
        'product',
        'product.business_id = variant.business_id AND product.deleted_at IS NULL',
      )
      .leftJoinAndSelect('movement.user', 'actor')
      .where('movement.business_id = :businessId', {
        businessId: context.businessId,
      })
      .andWhere('movement.deleted_at IS NULL')
      .orderBy('movement.created_at', 'DESC')
      .addOrderBy('movement.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    if (query.variantId) {
      qb.andWhere('movement.variant_id = :variantId', {
        variantId: query.variantId,
      });
    }
    if (query.type) {
      qb.andWhere('movement.type = :type', { type: query.type });
    }
    const [rows, total] = await qb.getManyAndCount();
    const stocks = await this.stocksForVariants(
      context,
      rows.map((row) => row.variantId),
    );
    return {
      items: rows.map((row) => {
        if (!row.variant?.product) {
          throw new Error('El movimiento no tiene producto o variante');
        }
        return this.toView(
          context,
          row,
          row.variant.product.name,
          row.variant.name,
          stocks.get(row.variantId) ?? 0,
          row.user?.fullName ?? null,
        );
      }),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async stocksForVariants(
    context: BusinessContext,
    variantIds: string[],
  ): Promise<Map<string, number>> {
    const result = new Map(variantIds.map((id) => [id, 0]));
    if (variantIds.length === 0) return result;
    const rows = await this.movements
      .createQueryBuilder('movement')
      .select('movement.variant_id', 'variantId')
      .addSelect('SUM(movement.quantity)', 'stock')
      .where('movement.business_id = :businessId', {
        businessId: context.businessId,
      })
      .andWhere('movement.variant_id IN (:...variantIds)', { variantIds })
      .andWhere('movement.deleted_at IS NULL')
      .groupBy('movement.variant_id')
      .getRawMany<{ variantId: string; stock: string }>();
    for (const row of rows) result.set(row.variantId, Number(row.stock));
    return result;
  }

  async stock(
    context: BusinessContext,
    query: { page?: number; limit?: number; search?: string },
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const qb = this.variants
      .createQueryBuilder('variant')
      .innerJoinAndSelect(
        'variant.product',
        'product',
        'product.business_id = variant.business_id AND product.deleted_at IS NULL',
      )
      .where('variant.business_id = :businessId', {
        businessId: context.businessId,
      })
      .andWhere('variant.deleted_at IS NULL')
      .orderBy('product.name', 'ASC')
      .addOrderBy('variant.name', 'ASC')
      .addOrderBy('variant.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);
    if (query.search) {
      const search = query.search.replace(/[\\%_]/g, '\\$&');
      qb.andWhere(
        `(product.name ILIKE :search OR variant.name ILIKE :search OR variant.sku ILIKE :search OR variant.barcode ILIKE :search)`,
        { search: `%${search}%` },
      );
    }
    const [variants, total] = await qb.getManyAndCount();
    const stocks = await this.stocksForVariants(
      context,
      variants.map((variant) => variant.id),
    );
    return {
      items: variants.map((variant) => {
        if (!variant.product) {
          throw new Error('La variante no tiene un producto');
        }
        return {
          variantId: variant.id,
          productId: variant.productId,
          productName: variant.product.name,
          variantName: variant.name,
          sku: variant.sku,
          barcode: variant.barcode,
          price: variant.price,
          effectivePrice: variant.price ?? variant.product.price,
          minStock: variant.minStock,
          isActive: variant.isActive,
          stock: stocks.get(variant.id) ?? 0,
          ...(can(context.role, Permission.CostsView)
            ? {
                effectiveCost: variant.cost ?? variant.product.cost,
              }
            : {}),
        };
      }),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  private assertValidMovement(
    context: BusinessContext,
    dto: InventoryMovementInput,
  ): void {
    const signError = movementQuantityError(dto.type, dto.quantity);
    if (signError) throw new BadRequestException(signError);
    if (dto.type === InventoryMovementType.ADJUSTMENT && !dto.reason?.trim()) {
      throw new BadRequestException(
        'Escribe la razón del ajuste de inventario',
      );
    }
    if (
      dto.unitCost !== undefined &&
      !can(context.role, Permission.CostsView)
    ) {
      throw new ForbiddenException('Tu rol no puede ver ni cambiar los costos');
    }
  }

  private toView(
    context: BusinessContext,
    movement: InventoryMovement,
    productName: string,
    variantName: string,
    stock: number,
    createdByName: string | null = null,
  ): InventoryMovementView {
    const view: InventoryMovementView = {
      id: movement.id,
      variantId: movement.variantId,
      productName,
      variantName,
      type: movement.type,
      quantity: movement.quantity,
      reason: movement.reason,
      createdBy: movement.createdBy,
      createdByName,
      createdAt: movement.createdAt,
      stock,
    };
    if (can(context.role, Permission.CostsView) && movement.unitCost !== null) {
      view.unitCost = Number(movement.unitCost);
    }
    return view;
  }
}
