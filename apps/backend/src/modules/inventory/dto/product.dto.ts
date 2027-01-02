import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { trimText } from './category.dto';

/** Tope razonable para un precio: cabe en numeric(14,2) con margen. */
const MAX_MONEY = 999_999_999_999;

const money = { maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false };

/** Texto vacío cuenta como "sin valor" (null) para los campos opcionales. */
const emptyToNull = ({ value }: { value: unknown }) => {
  const text = trimText({ value });
  return text === '' ? null : text;
};

export class CreateProductDto {
  @ApiProperty({ example: 'Gaseosa 400 ml', maxLength: 150 })
  @Transform(trimText)
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'Escribe el nombre del producto' })
  @MaxLength(150, { message: 'El nombre no puede pasar de 150 caracteres' })
  name!: string;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString({ message: 'La descripción debe ser texto' })
  @MaxLength(500, {
    message: 'La descripción no puede pasar de 500 caracteres',
  })
  description?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4', { message: 'La categoría no es válida' })
  categoryId?: string | null;

  @ApiProperty({ example: 2500, description: 'Precio de venta' })
  @IsNumber(money, {
    message: 'El precio debe ser un número con máximo 2 decimales',
  })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El precio es demasiado grande' })
  price!: number;

  @ApiPropertyOptional({
    example: 1800,
    description:
      'Costo de compra. Solo se puede enviar con el permiso costs.view',
  })
  @IsOptional()
  @IsNumber(money, {
    message: 'El costo debe ser un número con máximo 2 decimales',
  })
  @Min(0, { message: 'El costo no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El costo es demasiado grande' })
  cost?: number;

  @ApiPropertyOptional({
    example: 10,
    minimum: 0,
    description: 'Crea un movimiento INITIAL si es mayor que cero',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El stock inicial debe ser un número entero' })
  @Min(0, { message: 'El stock inicial no puede ser negativo' })
  @Max(2_147_483_647, { message: 'El stock inicial es demasiado grande' })
  initialStock?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  isActive?: boolean;
}

/** Cambios parciales: solo se toca lo que viene en la petición. */
export class UpdateProductDto {
  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @Transform(trimText)
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(150, { message: 'El nombre no puede pasar de 150 caracteres' })
  name?: string;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString({ message: 'La descripción debe ser texto' })
  @MaxLength(500, {
    message: 'La descripción no puede pasar de 500 caracteres',
  })
  description?: string | null;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'null deja el producto sin categoría',
  })
  @IsOptional()
  @IsUUID('4', { message: 'La categoría no es válida' })
  categoryId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber(money, {
    message: 'El precio debe ser un número con máximo 2 decimales',
  })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El precio es demasiado grande' })
  price?: number;

  @ApiPropertyOptional({ description: 'Solo con el permiso costs.view' })
  @IsOptional()
  @IsNumber(money, {
    message: 'El costo debe ser un número con máximo 2 decimales',
  })
  @Min(0, { message: 'El costo no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El costo es demasiado grande' })
  cost?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  isActive?: boolean;
}

export class ListProductsQuery {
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

  @ApiPropertyOptional({ description: 'Busca en el nombre' })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MaxLength(100, { message: 'La búsqueda es demasiado larga' })
  search?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'La categoría no es válida' })
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Solo activos (true) o solo inactivos (false)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean({ message: 'El filtro de estado debe ser true o false' })
  active?: boolean;
}
