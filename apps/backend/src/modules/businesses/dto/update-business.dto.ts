import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateBusinessDto } from './create-business.dto';

/**
 * Datos del negocio que se pueden cambiar. La dirección de la tienda (`slug`) no: cambiarla
 * rompería los enlaces que los clientes ya tienen.
 */
export class UpdateBusinessDto extends PartialType(
  OmitType(CreateBusinessDto, ['slug'] as const),
) {}
