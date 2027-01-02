import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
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
  CreateProductDto,
  ListProductsQuery,
  UpdateProductDto,
} from './dto/product.dto';
import { ProductsService } from './products.service';

/**
 * Productos del negocio activo. Ver: inventory.view; crear, editar y borrar: inventory.manage.
 * El costo solo aparece (y solo se puede cambiar) con costs.view.
 */
@ApiTags('inventory')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: 'Lista productos con paginación, búsqueda por nombre y filtros',
  })
  @RequirePermission(Permission.InventoryView)
  list(
    @CurrentBusiness() business: BusinessContext,
    @Query() query: ListProductsQuery,
  ) {
    return this.products.list(business, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Un producto' })
  @ApiNotFoundResponse({ description: 'El producto no existe en este negocio' })
  @RequirePermission(Permission.InventoryView)
  get(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.products.get(business, id);
  }

  @Post()
  @ApiOperation({ summary: 'Crea un producto' })
  @ApiBadRequestResponse({
    description: 'Datos no válidos o categoría inexistente',
  })
  @RequirePermission(Permission.InventoryManage)
  create(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
    @Body() dto: CreateProductDto,
  ) {
    return this.products.create(business, userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cambia solo los campos enviados' })
  @ApiBadRequestResponse({
    description: 'Datos no válidos o categoría inexistente',
  })
  @ApiNotFoundResponse({ description: 'El producto no existe en este negocio' })
  @RequirePermission(Permission.InventoryManage)
  update(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.products.update(business, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Borra un producto (borrado lógico)' })
  @ApiNotFoundResponse({ description: 'El producto no existe en este negocio' })
  @HttpCode(204)
  @RequirePermission(Permission.InventoryManage)
  remove(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.products.remove(business, id);
  }
}
