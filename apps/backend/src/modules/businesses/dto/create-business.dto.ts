import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const lower = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class CreateBusinessDto {
  @ApiProperty({ example: 'Tienda La Esquina' })
  @Transform(trim)
  @IsString({ message: 'El nombre es obligatorio' })
  @Length(2, 150, { message: 'El nombre debe tener entre 2 y 150 caracteres' })
  name!: string;

  @ApiPropertyOptional({
    example: 'la-esquina',
    description:
      'Dirección de la tienda. Si se omite, se genera desde el nombre.',
  })
  @IsOptional()
  @Transform(lower)
  @IsString()
  @Length(3, 80, { message: 'La dirección debe tener entre 3 y 80 caracteres' })
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'La dirección solo admite letras minúsculas, números y guiones',
  })
  slug?: string;

  @ApiPropertyOptional({ example: 'COP', default: 'COP' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @Matches(/^[A-Z]{3}$/, { message: 'La moneda debe tener 3 letras (ej. COP)' })
  currency?: string;

  @ApiPropertyOptional({ example: 'America/Bogota', default: 'America/Bogota' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(3, 60, { message: 'La zona horaria no es válida' })
  timezone?: string;
}
