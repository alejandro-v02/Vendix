import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, MaxLength } from 'class-validator';
import { BusinessRole } from '../business-membership.entity';

/** Roles que se pueden dar a un miembro: el OWNER es único y no se asigna. */
export const ASSIGNABLE_ROLES = [
  BusinessRole.ADMIN,
  BusinessRole.MANAGER,
  BusinessRole.EMPLOYEE,
] as const;

const ROLE_MESSAGE = 'El rol debe ser ADMIN, MANAGER o EMPLOYEE';

export class AddMemberDto {
  @ApiProperty({ example: 'ana@ejemplo.com' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Escribe un correo válido' })
  @MaxLength(255, { message: 'El correo es demasiado largo' })
  email!: string;

  @ApiProperty({ enum: ASSIGNABLE_ROLES })
  @IsIn(ASSIGNABLE_ROLES, { message: ROLE_MESSAGE })
  role!: BusinessRole;
}

export class ChangeRoleDto {
  @ApiProperty({ enum: ASSIGNABLE_ROLES })
  @IsIn(ASSIGNABLE_ROLES, { message: ROLE_MESSAGE })
  role!: BusinessRole;
}
