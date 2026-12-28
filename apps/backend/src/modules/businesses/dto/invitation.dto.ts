import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class TokenDto {
  @ApiProperty({ description: 'El token que viene en el enlace del correo' })
  @IsString({ message: 'La invitación no es válida' })
  @Length(20, 200, { message: 'La invitación no es válida' })
  token!: string;
}
