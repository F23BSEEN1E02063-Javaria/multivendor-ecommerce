from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils.timezone import now

from .models import Shop, Product, Cart, CartItem, Order, OrderItem, Coupon

User = get_user_model()


# ------------------ USER SERIALIZER ------------------
class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=5)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'role']

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("This email is already registered.")
        return value

    def validate_role(self, value):
        if value not in ['admin', 'seller', 'buyer']:
            raise serializers.ValidationError("Invalid role selected.")
        return value

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


# ------------------ SHOP SERIALIZER ------------------
class ShopSerializer(serializers.ModelSerializer):
    seller_name = serializers.CharField(source='seller.username', read_only=True)

    class Meta:
        model = Shop
        fields = ['id', 'seller', 'seller_name', 'name', 'description']
        read_only_fields = ['seller']


# ------------------ PRODUCT SERIALIZER ------------------
class ProductSerializer(serializers.ModelSerializer):
    shop_name = serializers.CharField(source='shop.name', read_only=True)
    seller_name = serializers.CharField(source='shop.seller.username', read_only=True)

    class Meta:
        model = Product
        fields = ['id', 'shop', 'shop_name', 'seller_name', 'name', 'description', 'price', 'stock', 'image']

    def validate_shop(self, value):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            if request.user.role == 'seller' and value.seller != request.user:
                raise serializers.ValidationError("You can only add products to your own shop.")
        return value

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value

    def validate_stock(self, value):
        if value < 0:
            raise serializers.ValidationError("Stock cannot be negative.")
        return value
# ------------------ CART ITEM SERIALIZER ------------------
class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_price = serializers.DecimalField(
        source='product.price',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ['id', 'cart', 'product', 'product_name', 'product_price', 'quantity', 'subtotal']
        read_only_fields = ['cart']

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than 0.")
        return value

    def get_subtotal(self, obj):
        return obj.product.price * obj.quantity


# ------------------ CART SERIALIZER ------------------
class CartSerializer(serializers.ModelSerializer):
    buyer_name = serializers.CharField(source='buyer.username', read_only=True)
    items = CartItemSerializer(many=True, read_only=True)
    total_price = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'buyer', 'buyer_name', 'created_at', 'items', 'total_price']
        read_only_fields = ['buyer']

    def get_total_price(self, obj):
        return sum(item.product.price * item.quantity for item in obj.items.all())


# ------------------ ORDER ITEM SERIALIZER ------------------
class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'quantity', 'price']


# ------------------ ORDER SERIALIZER ------------------
class OrderSerializer(serializers.ModelSerializer):
    buyer_name = serializers.CharField(source='buyer.username', read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    total_order_price = serializers.SerializerMethodField()
    coupon_code = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'buyer',
            'buyer_name',
            'cart',
            'created_at',
            'status',
            'items',
            'total_order_price',
            'coupon_code'
        ]
        read_only_fields = ['buyer', 'status']

    def get_total_order_price(self, obj):
        return sum(item.price * item.quantity for item in obj.items.all())


# ------------------ COUPON SERIALIZER ------------------
class CouponSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = Coupon
        fields = [
            'id',
            'code',
            'discount_type',
            'discount_value',
            'min_order_value',
            'max_uses',
            'expiry_date',
            'created_by',
            'created_by_name'
        ]
        read_only_fields = ['created_by']

    def validate_discount_value(self, value):
        if value <= 0:
            raise serializers.ValidationError("Discount value must be greater than 0.")
        return value

    def validate_expiry_date(self, value):
        if value < now().date():
            raise serializers.ValidationError("Expiry date cannot be in the past.")
        return value