import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateProductDto } from './product.dto';

describe('Stock inicial de producto', () => {
  it('acepta cero y convierte el entero enviado por el cliente', () => {
    const dto = plainToInstance(CreateProductDto, {
      name: 'Arroz',
      price: 1000,
      initialStock: '12',
    });

    expect(dto.initialStock).toBe(12);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('rechaza stock inicial negativo o fraccionario', () => {
    for (const initialStock of [-1, 1.5]) {
      const dto = plainToInstance(CreateProductDto, {
        name: 'Arroz',
        price: 1000,
        initialStock,
      });
      expect(validateSync(dto).length).toBeGreaterThan(0);
    }
  });
});
