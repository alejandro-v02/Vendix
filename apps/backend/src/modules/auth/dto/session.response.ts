import { ApiProperty } from '@nestjs/swagger';

/** Solo describe la respuesta para Swagger; el servicio devuelve objetos planos. */
export class PublicUserResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'ana@ejemplo.com' }) email!: string;
  @ApiProperty({ example: 'Ana Gómez' }) fullName!: string;
  @ApiProperty({
    description: 'Si confirmó su correo con el enlace que se le envió',
  })
  emailVerified!: boolean;
}

export class SessionResponse {
  @ApiProperty({
    description: 'JWT de 15 minutos. Va en `Authorization: Bearer`.',
  })
  accessToken!: string;

  @ApiProperty({
    description:
      'Token de renovación (30 días). Se gasta al usarlo: la respuesta de `/auth/refresh` trae uno nuevo.',
    example: 'k3Jx…43 caracteres',
  })
  refreshToken!: string;

  @ApiProperty({ type: PublicUserResponse })
  user!: PublicUserResponse;
}
