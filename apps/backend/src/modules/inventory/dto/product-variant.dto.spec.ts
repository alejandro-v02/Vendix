import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  CreateProductVariantDto,
  UpdateProductVariantDto,
} from './product-variant.dto';

describe('DTO de variantes de producto', () => {
  it('normaliza el SKU y elimina texto opcional vacío', () => {
    const dto = plainToInstance(CreateProductVariantDto, {
      name: ' M   / Rojo ',
      sku: ' cam  - roj\tm ',
      barcode: '   ',
    });

    expect(dto).toMatchObject({
      name: 'M / Rojo',
      sku: 'CAM-ROJM',
      barcode: null,
    });
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('acepta limpiar los campos opcionales en una actualización', () => {
    const dto = plainToInstance(UpdateProductVariantDto, {
      sku: '',
      barcode: null,
      price: null,
      cost: null,
    });

    expect(dto).toMatchObject({
      sku: null,
      barcode: null,
      price: null,
      cost: null,
    });
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('rechaza datos fuera de los límites de una variante', () => {
    const dto = plainToInstance(CreateProductVariantDto, {
      name: 'X'.repeat(101),
      sku: 'S'.repeat(61),
      barcode: '1'.repeat(65),
      price: -1,
      cost: 1.234,
      minStock: -1,
    });

    expect(validateSync(dto).length).toBeGreaterThanOrEqual(6);
  });

  it('acepta un stock inicial entero y rechaza valores negativos o fraccionarios', () => {
    const valid = plainToInstance(CreateProductVariantDto, {
      name: 'S',
      initialStock: 8,
    });
    expect(validateSync(valid)).toHaveLength(0);

    for (const initialStock of [-1, 1.5]) {
      const invalid = plainToInstance(CreateProductVariantDto, {
        name: 'S',
        initialStock,
      });
      expect(validateSync(invalid).length).toBeGreaterThan(0);
    }
  });
});
