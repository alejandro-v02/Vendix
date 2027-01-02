import { BusinessContext } from '../businesses/business-context';
import { can, Permission } from '../businesses/permissions';
import { ProductVariant } from './product-variant.entity';
import { Product } from './product.entity';

export interface ProductVariantView {
  id: string;
  productId: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  price: number | null;
  effectivePrice: number;
  effectiveCost?: number;
  stock: number;
  minStock: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function toProductVariantView(
  context: BusinessContext,
  variant: ProductVariant,
  product: Product,
  stock = 0,
): ProductVariantView {
  const view: ProductVariantView = {
    id: variant.id,
    productId: variant.productId,
    name: variant.name,
    sku: variant.sku,
    barcode: variant.barcode,
    price: variant.price,
    effectivePrice: variant.price ?? product.price,
    stock,
    minStock: variant.minStock,
    isActive: variant.isActive,
    createdAt: variant.createdAt,
    updatedAt: variant.updatedAt,
  };
  if (can(context.role, Permission.CostsView)) {
    view.effectiveCost = variant.cost ?? product.cost;
  }
  return view;
}
