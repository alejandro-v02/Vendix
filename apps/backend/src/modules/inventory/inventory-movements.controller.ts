import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard, CurrentUserId } from '../auth/auth.guard';
import {
  type BusinessContext,
  CurrentBusiness,
} from '../businesses/business-context';
import { Permission } from '../businesses/permissions';
import { RequirePermission } from '../businesses/require-permission';
import {
  CreateInventoryMovementDto,
  InventoryStockQuery,
  ListInventoryMovementsQuery,
} from './dto/inventory-movement.dto';
import { InventoryMovementsService } from './inventory-movements.service';

@ApiTags('inventory')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('inventory')
export class InventoryMovementsController {
  constructor(private readonly movements: InventoryMovementsService) {}

  @Post('movements')
  @ApiOperation({ summary: 'Registra un movimiento inmutable de inventario' })
  @ApiBadRequestResponse({
    description:
      'Datos inválidos o signo incorrecto para el tipo de movimiento',
  })
  @ApiConflictResponse({
    description: 'El movimiento dejaría el stock negativo',
  })
  @ApiNotFoundResponse({
    description: 'La variante no existe en este negocio',
  })
  @RequirePermission(Permission.InventoryManage)
  record(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
    @Body() dto: CreateInventoryMovementDto,
  ) {
    return this.movements.record(business, userId, dto);
  }

  @Get('movements')
  @ApiOperation({ summary: 'Historial paginado de movimientos' })
  @ApiBadRequestResponse({ description: 'Filtros no válidos' })
  @RequirePermission(Permission.InventoryView)
  list(
    @CurrentBusiness() business: BusinessContext,
    @Query() query: ListInventoryMovementsQuery,
  ) {
    return this.movements.list(business, query);
  }

  @Get('stock')
  @ApiOperation({
    summary: 'Stock actual por variante, calculado por movimientos',
  })
  @ApiBadRequestResponse({ description: 'Filtros no válidos' })
  @RequirePermission(Permission.InventoryView)
  stock(
    @CurrentBusiness() business: BusinessContext,
    @Query() query: InventoryStockQuery,
  ) {
    return this.movements.stock(business, query);
  }
}
