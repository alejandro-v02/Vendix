import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Quita espacios sobrantes antes de validar, para que "  Aseo " y "Aseo" sean lo mismo. */
export const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;

export class CategoryDto {
  @ApiProperty({ example: 'Bebidas', maxLength: 80 })
  @Transform(trimText)
  @IsString({ message: 'El nombre debe ser texto' })
  @IsNotEmpty({ message: 'Escribe el nombre de la categoría' })
  @MaxLength(80, { message: 'El nombre no puede pasar de 80 caracteres' })
  name!: string;
}
