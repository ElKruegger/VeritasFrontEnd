// Short names for the API's response shapes. Everything here comes from
// schema.d.ts, generated from the backend's OpenAPI document
// (`npm run api:sync`): when a DTO changes in the backend, the build breaks
// here instead of a page breaking in production.
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type Brand = Schemas["BrandDto"];
export type Category = Schemas["CategoryDto"];
export type Product = Schemas["ProductDto"];
export type ProductImage = Schemas["ProductImageDto"];
export type ProductVariant = Schemas["ProductVariantDto"];
export type ProductListItem = Schemas["ProductListItemDto"];
export type ProductPage = Schemas["PagedResultOfProductListItemDto"];
export type ProductFilters = Schemas["ProductFiltersDto"];
export type ProductSort = Schemas["ProductSort"];
export type User = Schemas["UserDto"];
export type Bag = Schemas["CartDto"];
export type BagItem = Schemas["CartItemDto"];
export type Address = Schemas["AddressDto"];
export type SaveAddress = Schemas["SaveAddressDto"];
export type CheckoutStarted = Schemas["CheckoutStartedDto"];
export type Order = Schemas["OrderDto"];
export type OrderItem = Schemas["OrderItemDto"];
export type OrderStatus = Schemas["OrderStatus"];
export type OrderSummary = Schemas["OrderSummaryDto"];
export type OrderPage = Schemas["PagedResultOfOrderSummaryDto"];
