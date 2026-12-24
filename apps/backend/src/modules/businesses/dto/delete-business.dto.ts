import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MinLength } from 'class-validator';

export class DeleteBusinessDto {
  @ApiProperty({
    example: 'Tienda La Esquina',
    description:
      'El nombre exacto del negocio, para confirmar que no es un descuido.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'Escribe el nombre del negocio para confirmar' })
  @MinLength(1, { message: 'Escribe el nombre del negocio para confirmar' })
  confirmName!: string;
}
