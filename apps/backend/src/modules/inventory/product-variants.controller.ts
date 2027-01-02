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
  CreateProductVariantDto,
  LookupVariantQuery,
  UpdateProductVariantDto,
} from './dto/product-variant.dto';
import { ProductVariantsService } from './product-variants.service';

@ApiTags('inventory')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('products/:productId/variants')
export class ProductVariantsController {
  constructor(private readonly variants: ProductVariantsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista las variantes de un producto' })
  @ApiBadRequestResponse({ description: 'El identificador no es válido' })
  @ApiNotFoundResponse({
    description: 'El producto no existe en este negocio',
  })
  @RequirePermission(Permission.InventoryView)
  list(
    @CurrentBusiness() business: BusinessContext,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.variants.list(business, productId);
  }

  @Post()
  @ApiOperation({ summary: 'Crea una variante de producto' })
  @ApiBadRequestResponse({ description: 'Los datos no son válidos' })
  @ApiConflictResponse({
    description: 'El SKU o código de barras ya existe en este negocio',
  })
  @ApiNotFoundResponse({
    description: 'El producto no existe en este negocio',
  })
  @RequirePermission(Permission.InventoryManage)
  create(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreateProductVariantDto,
  ) {
    return this.variants.create(business, userId, productId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cambia solo los campos enviados de una variante' })
  @ApiBadRequestResponse({ description: 'Los datos no son válidos' })
  @ApiConflictResponse({
    description: 'El SKU o código de barras ya existe en este negocio',
  })
  @ApiNotFoundResponse({
    description: 'La variante no existe en este producto y negocio',
  })
  @RequirePermission(Permission.InventoryManage)
  update(
    @CurrentBusiness() business: BusinessContext,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductVariantDto,
  ) {
    return this.variants.update(business, productId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Borra una variante (borrado lógico)' })
  @ApiBadRequestResponse({ description: 'El identificador no es válido' })
  @ApiConflictResponse({
    description: 'Un producto debe conservar al menos una variante',
  })
  @ApiNotFoundResponse({
    description: 'La variante no existe en este producto y negocio',
  })
  @HttpCode(204)
  @RequirePermission(Permission.InventoryManage)
  remove(
    @CurrentBusiness() business: BusinessContext,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.variants.remove(business, productId, id);
  }
}

@ApiTags('inventory')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('variants')
export class VariantLookupController {
  constructor(private readonly variants: ProductVariantsService) {}

  @Get('lookup')
  @ApiOperation({ summary: 'Busca una variante por SKU o código de barras' })
  @ApiBadRequestResponse({ description: 'El código no es válido' })
  @ApiNotFoundResponse({
    description: 'No hay una variante con ese código en este negocio',
  })
  @RequirePermission(Permission.InventoryView)
  lookup(
    @CurrentBusiness() business: BusinessContext,
    @Query() query: LookupVariantQuery,
  ) {
    return this.variants.lookup(business, query.code);
  }
}
