import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class RefreshDto {
  @ApiProperty({
    description: 'El token de renovación recibido al iniciar sesión.',
  })
  @IsString({ message: 'Falta el token de renovación' })
  @Length(20, 200, { message: 'El token de renovación no es válido' })
  refreshToken!: string;
}
