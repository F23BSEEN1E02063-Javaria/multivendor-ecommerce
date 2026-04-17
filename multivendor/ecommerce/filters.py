from django_filters import rest_framework as filters
from .models import Product, Order


class ProductFilter(filters.FilterSet):
    min_price = filters.NumberFilter(field_name="price", lookup_expr='gte')
    max_price = filters.NumberFilter(field_name="price", lookup_expr='lte')
    name = filters.CharFilter(field_name="name", lookup_expr='icontains')
    shop_name = filters.CharFilter(field_name="shop__name", lookup_expr='icontains')
    seller_name = filters.CharFilter(field_name="shop__seller__username", lookup_expr='icontains')
    stock = filters.NumberFilter(field_name="stock")

    class Meta:
        model = Product
        fields = ['shop', 'min_price', 'max_price', 'name', 'shop_name', 'seller_name', 'stock']


class OrderFilter(filters.FilterSet):
    status = filters.CharFilter(field_name="status", lookup_expr='iexact')
    buyer = filters.NumberFilter(field_name="buyer__id")
    created_after = filters.DateTimeFilter(field_name="created_at", lookup_expr='gte')
    created_before = filters.DateTimeFilter(field_name="created_at", lookup_expr='lte')

    class Meta:
        model = Order
        fields = ['status', 'buyer', 'created_after', 'created_before']