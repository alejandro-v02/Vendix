import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { isUniqueViolation } from '../../common/database-errors';
import { TenantRepository } from '../../common/tenancy/tenant-repository';
import { BusinessContext } from '../businesses/business-context';
import { can, Permission } from '../businesses/permissions';
import { InventoryMovementType } from './inventory-movement.entity';
import {
  CreateProductVariantDto,
  UpdateProductVariantDto,
} from './dto/product-variant.dto';
import { ProductVariant } from './product-variant.entity';
import {
  ProductVariantView,
  toProductVariantView,
} from './product-variant.view';
import { Product } from './product.entity';
import { InventoryMovementsService } from './inventory-movements.service';

const PRODUCT_NOT_FOUND = 'Producto no encontrado';
const VARIANT_NOT_FOUND = 'Variante no encontrada';
const DUPLICATE_CODE = 'El SKU o código de barras ya existe en este negocio';

export interface ProductVariantLookupView extends ProductVariantView {
  productName: string;
}

/** Variantes del catálogo activo; todas las consultas comerciales son tenant-scoped. */
@Injectable()
export class ProductVariantsService {
  constructor(
    @InjectRepository(ProductVariant)
    private readonly variants: Repository<ProductVariant>,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    private readonly dataSource: DataSource,
    private readonly movements: InventoryMovementsService,
  ) {}

  private variantRepo(context: BusinessContext) {
    return new TenantRepository(this.variants, context.businessId);
  }

  private productRepo(context: BusinessContext) {
    return new TenantRepository(this.products, context.businessId);
  }

  async list(
    context: BusinessContext,
    productId: string,
  ): Promise<ProductVariantView[]> {
    const product = await this.productRepo(context).findById(productId);
    if (!product) throw new NotFoundException(PRODUCT_NOT_FOUND);
    const grouped = await this.listForProducts(context, [product]);
    return grouped.get(product.id) ?? [];
  }

  async listForProducts(
    context: BusinessContext,
    products: Product[],
  ): Promise<Map<string, ProductVariantView[]>> {
    const grouped = new Map(
      products.map((product) => [product.id, [] as ProductVariantView[]]),
    );
    if (products.length === 0) return grouped;

    const variants = await this.variantRepo(context).find({
      where: { productId: In(products.map((product) => product.id)) },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );
    const stocks = await this.movements.stocksForVariants(
      context,
      variants.map((variant) => variant.id),
    );
    for (const variant of variants) {
      const product = productsById.get(variant.productId);
      if (!product) continue;
      grouped
        .get(product.id)
        ?.push(
          toProductVariantView(
            context,
            variant,
            product,
            stocks.get(variant.id) ?? 0,
          ),
        );
    }
    return grouped;
  }

  async create(
    context: BusinessContext,
    userId: string,
    productId: string,
    dto: CreateProductVariantDto,
  ): Promise<ProductVariantView> {
    this.assertCanSetCost(context, dto.cost);

    try {
      const { variant, product } = await this.dataSource.transaction(
        async (manager) => {
          const products = new TenantRepository(
            manager.getRepository(Product),
            context.businessId,
          );
          const product = await products.findById(productId, {
            mode: 'pessimistic_write',
          });
          if (!product) throw new NotFoundException(PRODUCT_NOT_FOUND);

          const repo = new TenantRepository(
            manager.getRepository(ProductVariant),
            context.businessId,
          );
          const saved = await repo.save(
            repo.create({
              productId,
              name: dto.name,
              sku: dto.sku ?? null,
              barcode: dto.barcode ?? null,
              price: dto.price ?? null,
              cost: dto.cost ?? null,
              minStock: dto.minStock ?? 0,
              isActive: dto.isActive ?? true,
            }),
          );
          if ((dto.initialStock ?? 0) > 0) {
            await this.movements.recordWithManager(manager, context, userId, {
              variantId: saved.id,
              type: InventoryMovementType.INITIAL,
              quantity: dto.initialStock ?? 0,
            });
          }
          return { variant: saved, product };
        },
      );
      return toProductVariantView(
        context,
        variant,
        product,
        dto.initialStock ?? 0,
      );
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_CODE);
      }
      throw error;
    }
  }

  async update(
    context: BusinessContext,
    productId: string,
    id: string,
    dto: UpdateProductVariantDto,
  ): Promise<ProductVariantView> {
    this.assertCanSetCost(context, dto.cost);
    const repo = this.variantRepo(context);
    const variant = await repo.findById(id);
    if (!variant || variant.productId !== productId) {
      throw new NotFoundException(VARIANT_NOT_FOUND);
    }
    const product = await this.productRepo(context).findById(productId);
    if (!product) throw new NotFoundException(PRODUCT_NOT_FOUND);

    if (dto.name !== undefined) variant.name = dto.name;
    if (dto.sku !== undefined) variant.sku = dto.sku;
    if (dto.barcode !== undefined) variant.barcode = dto.barcode;
    if (dto.price !== undefined) variant.price = dto.price;
    if (dto.cost !== undefined) variant.cost = dto.cost;
    if (dto.minStock !== undefined) variant.minStock = dto.minStock;
    if (dto.isActive !== undefined) variant.isActive = dto.isActive;
    try {
      const saved = await repo.save(variant);
      const stocks = await this.movements.stocksForVariants(context, [
        saved.id,
      ]);
      return toProductVariantView(
        context,
        saved,
        product,
        stocks.get(saved.id) ?? 0,
      );
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_CODE);
      }
      throw error;
    }
  }

  async remove(
    context: BusinessContext,
    productId: string,
    id: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const products = new TenantRepository(
        manager.getRepository(Product),
        context.businessId,
      );
      const product = await products.findById(productId, {
        mode: 'pessimistic_write',
      });
      if (!product) throw new NotFoundException(PRODUCT_NOT_FOUND);

      const variants = new TenantRepository(
        manager.getRepository(ProductVariant),
        context.businessId,
      );
      const variant = await variants.findById(id);
      if (!variant || variant.productId !== productId) {
        throw new NotFoundException(VARIANT_NOT_FOUND);
      }
      if ((await variants.count({ productId })) <= 1) {
        throw new ConflictException(
          'Un producto debe conservar al menos una variante',
        );
      }
      if (!(await variants.remove(id))) {
        throw new NotFoundException(VARIANT_NOT_FOUND);
      }
    });
  }

  async lookup(
    context: BusinessContext,
    code: string,
  ): Promise<ProductVariantLookupView> {
    const repo = this.variantRepo(context);
    const normalizedSku = code.replace(/\s+/g, '').toUpperCase();
    const barcode = code.trim();
    const bySku = normalizedSku
      ? await repo.find({ where: { sku: normalizedSku }, take: 1 })
      : [];
    const variant =
      bySku[0] ??
      (
        await repo.find({
          where: { barcode },
          take: 1,
        })
      )[0];
    if (!variant) throw new NotFoundException(VARIANT_NOT_FOUND);

    const product = await this.productRepo(context).findById(variant.productId);
    if (!product) throw new NotFoundException(VARIANT_NOT_FOUND);
    const stocks = await this.movements.stocksForVariants(context, [
      variant.id,
    ]);
    return {
      ...toProductVariantView(
        context,
        variant,
        product,
        stocks.get(variant.id) ?? 0,
      ),
      productName: product.name,
    };
  }

  private assertCanSetCost(
    context: BusinessContext,
    cost?: number | null,
  ): void {
    if (cost !== undefined && !can(context.role, Permission.CostsView)) {
      throw new ForbiddenException('Tu rol no puede ver ni cambiar los costos');
    }
  }
}
