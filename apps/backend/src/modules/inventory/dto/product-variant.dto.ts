import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { trimText } from './category.dto';

const MAX_MONEY = 999_999_999_999;
const money = { maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false };

const optionalText = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const text = value.trim();
  return text === '' ? null : text;
};

const normalizeSku = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const sku = value.replace(/\s+/g, '').toUpperCase();
  return sku === '' ? null : sku;
};

export class CreateProductVariantDto {
  @ApiProperty({ example: 'M / Rojo', maxLength: 100 })
  @Transform(trimText)
  @IsString({ message: 'El nombre de la variante debe ser texto' })
  @IsNotEmpty({ message: 'Escribe el nombre de la variante' })
  @MaxLength(100, {
    message: 'El nombre de la variante no puede pasar de 100 caracteres',
  })
  name!: string;

  @ApiPropertyOptional({
    example: 'CAM-ROJ-M',
    maxLength: 60,
    nullable: true,
  })
  @IsOptional()
  @Transform(normalizeSku)
  @IsString({ message: 'El SKU debe ser texto' })
  @MaxLength(60, { message: 'El SKU no puede pasar de 60 caracteres' })
  sku?: string | null;

  @ApiPropertyOptional({
    example: '7701234567890',
    maxLength: 64,
    nullable: true,
  })
  @IsOptional()
  @Transform(optionalText)
  @IsString({ message: 'El código de barras debe ser texto' })
  @MaxLength(64, {
    message: 'El código de barras no puede pasar de 64 caracteres',
  })
  barcode?: string | null;

  @ApiPropertyOptional({
    example: 2500,
    nullable: true,
    description: 'Si es null, se usa el precio del producto',
  })
  @IsOptional()
  @IsNumber(money, {
    message: 'El precio debe ser un número con máximo 2 decimales',
  })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El precio es demasiado grande' })
  price?: number | null;

  @ApiPropertyOptional({
    example: 1800,
    nullable: true,
    description: 'Solo con costs.view; null hereda el costo del producto',
  })
  @IsOptional()
  @IsNumber(money, {
    message: 'El costo debe ser un número con máximo 2 decimales',
  })
  @Min(0, { message: 'El costo no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El costo es demasiado grande' })
  cost?: number | null;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt({ message: 'El stock mínimo debe ser un número entero' })
  @Min(0, { message: 'El stock mínimo no puede ser negativo' })
  @Max(2_147_483_647, {
    message: 'El stock mínimo es demasiado grande',
  })
  minStock?: number;

  @ApiPropertyOptional({
    example: 10,
    minimum: 0,
    description: 'Crea un movimiento INITIAL si es mayor que cero',
  })
  @IsOptional()
  @IsInt({ message: 'El stock inicial debe ser un número entero' })
  @Min(0, { message: 'El stock inicial no puede ser negativo' })
  @Max(2_147_483_647, { message: 'El stock inicial es demasiado grande' })
  initialStock?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  isActive?: boolean;
}

export class UpdateProductVariantDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(trimText)
  @IsString({ message: 'El nombre de la variante debe ser texto' })
  @IsNotEmpty({ message: 'El nombre de la variante no puede quedar vacío' })
  @MaxLength(100, {
    message: 'El nombre de la variante no puede pasar de 100 caracteres',
  })
  name?: string;

  @ApiPropertyOptional({ maxLength: 60, nullable: true })
  @IsOptional()
  @Transform(normalizeSku)
  @IsString({ message: 'El SKU debe ser texto' })
  @MaxLength(60, { message: 'El SKU no puede pasar de 60 caracteres' })
  sku?: string | null;

  @ApiPropertyOptional({ maxLength: 64, nullable: true })
  @IsOptional()
  @Transform(optionalText)
  @IsString({ message: 'El código de barras debe ser texto' })
  @MaxLength(64, {
    message: 'El código de barras no puede pasar de 64 caracteres',
  })
  barcode?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsNumber(money, {
    message: 'El precio debe ser un número con máximo 2 decimales',
  })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El precio es demasiado grande' })
  price?: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Solo con costs.view',
  })
  @IsOptional()
  @IsNumber(money, {
    message: 'El costo debe ser un número con máximo 2 decimales',
  })
  @Min(0, { message: 'El costo no puede ser negativo' })
  @Max(MAX_MONEY, { message: 'El costo es demasiado grande' })
  cost?: number | null;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt({ message: 'El stock mínimo debe ser un número entero' })
  @Min(0, { message: 'El stock mínimo no puede ser negativo' })
  @Max(2_147_483_647, {
    message: 'El stock mínimo es demasiado grande',
  })
  minStock?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  isActive?: boolean;
}

export class LookupVariantQuery {
  @ApiProperty({ example: 'CAM-ROJ-M', maxLength: 64 })
  @Transform(optionalText)
  @IsString({ message: 'El código debe ser texto' })
  @IsNotEmpty({ message: 'Escribe el SKU o código de barras' })
  @MaxLength(64, { message: 'El código no puede pasar de 64 caracteres' })
  code!: string;
}
