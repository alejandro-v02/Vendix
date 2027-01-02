import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { InventoryMovementType } from '../inventory-movement.entity';
import { trimText } from './category.dto';

const MAX_MONEY = 999_999_999_999;

export class CreateInventoryMovementDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'La variante no es válida' })
  variantId!: string;

  @ApiProperty({ enum: InventoryMovementType })
  @IsEnum(InventoryMovementType, {
    message: 'El tipo de movimiento no es válido',
  })
  type!: InventoryMovementType;

  @ApiProperty({
    example: -2,
    description: 'Cantidad entera con signo; nunca cero',
  })
  @Type(() => Number)
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(-2_147_483_648, { message: 'La cantidad es demasiado pequeña' })
  @Max(2_147_483_647, { message: 'La cantidad es demasiado grande' })
  quantity!: number;

  @ApiPropertyOptional({
    example: 1800,
    description: 'Costo unitario. Solo con costs.view',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false },
    { message: 'El costo debe ser un número con máximo 2 decimales' },
  )
  @Min(0, { message: 'El costo no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El costo es demasiado grande' })
  unitCost?: number;

  @ApiPropertyOptional({ example: 'Conteo físico', maxLength: 200 })
  @IsOptional()
  @Transform(trimText)
  @IsString({ message: 'La razón debe ser texto' })
  @MaxLength(200, { message: 'La razón no puede pasar de 200 caracteres' })
  reason?: string;
}

export class ListInventoryMovementsQuery {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'La variante no es válida' })
  variantId?: string;

  @ApiPropertyOptional({ enum: InventoryMovementType })
  @IsOptional()
  @IsEnum(InventoryMovementType, {
    message: 'El tipo de movimiento no es válido',
  })
  type?: InventoryMovementType;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La página debe ser un número entero' })
  @Min(1, { message: 'La página empieza en 1' })
  page?: number;

  @ApiPropertyOptional({ default: 12, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El tamaño de página debe ser un número entero' })
  @Min(1, { message: 'El tamaño de página mínimo es 1' })
  @Max(50, { message: 'El tamaño de página máximo es 50' })
  limit?: number;
}

export class InventoryStockQuery {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La página debe ser un número entero' })
  @Min(1, { message: 'La página empieza en 1' })
  page?: number;

  @ApiPropertyOptional({ default: 12, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El tamaño de página debe ser un número entero' })
  @Min(1, { message: 'El tamaño de página mínimo es 1' })
  @Max(50, { message: 'El tamaño de página máximo es 50' })
  limit?: number;

  @ApiPropertyOptional({
    description: 'Busca producto, variante, SKU o código',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MaxLength(100, { message: 'La búsqueda es demasiado larga' })
  search?: string;
}
