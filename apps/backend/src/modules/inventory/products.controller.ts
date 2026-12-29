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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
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
  @RequirePermission(Permission.InventoryView)
  list(
    @CurrentBusiness() business: BusinessContext,
    @Query() query: ListProductsQuery,
  ) {
    return this.products.list(business, query);
  }

  @Get(':id')
  @RequirePermission(Permission.InventoryView)
  get(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.products.get(business, id);
  }

  @Post()
  @RequirePermission(Permission.InventoryManage)
  create(
    @CurrentBusiness() business: BusinessContext,
    @Body() dto: CreateProductDto,
  ) {
    return this.products.create(business, dto);
  }

  @Patch(':id')
  @RequirePermission(Permission.InventoryManage)
  update(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.products.update(business, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermission(Permission.InventoryManage)
  remove(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.products.remove(business, id);
  }
}
