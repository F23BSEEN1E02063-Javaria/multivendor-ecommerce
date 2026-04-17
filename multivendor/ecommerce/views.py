from decimal import Decimal
from django.utils.timezone import now
from django.db import transaction
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework import viewsets, generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import get_user_model
from rest_framework.exceptions import PermissionDenied
from django_filters.rest_framework import DjangoFilterBackend

from .models import Shop, Product, Cart, CartItem, Order, OrderItem, Coupon
from .serializers import (
    UserSerializer,
    ShopSerializer,
    ProductSerializer,
    CartSerializer,
    CartItemSerializer,
    OrderSerializer,
    CouponSerializer
)
from .filters import ProductFilter, OrderFilter
from .permissions import (
    IsAdminOrSellerReadOnly,
    IsOwnerSellerOrAdmin,
    IsOwnerBuyerOrAdmin
)

User = get_user_model()

@method_decorator(csrf_exempt, name='dispatch')
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)

            return Response({
                "message": "User registered successfully",
                "user": serializer.data,
                "refresh": str(refresh),
                "access": str(refresh.access_token)
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
# ------------------ Login View ------------------
@method_decorator(csrf_exempt, name='dispatch')
class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "role": request.user.role
        })


class ShopViewSet(viewsets.ModelViewSet):
    serializer_class = ShopSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Shop.objects.all()
        elif user.role == 'seller':
            return Shop.objects.filter(seller=user)
        # buyers can see all shops (read-only)
        return Shop.objects.all()

    def perform_create(self, serializer):
        if self.request.user.role != 'seller':
            raise PermissionDenied("Only sellers can create shops.")
        serializer.save(seller=self.request.user)

    def update(self, request, *args, **kwargs):
        shop = self.get_object()
        if request.user.role != 'admin' and shop.seller != request.user:
            raise PermissionDenied("You can only edit your own shop.")
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        shop = self.get_object()
        if request.user.role != 'admin' and shop.seller != request.user:
            raise PermissionDenied("You can only delete your own shop.")
        return super().destroy(request, *args, **kwargs)


# ------------------ PRODUCT VIEW ------------------
class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = ProductFilter
    search_fields = ['name', 'description', 'shop__name']
    ordering_fields = ['id', 'price', 'stock']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Product.objects.all()
        elif user.role == 'seller':
            return Product.objects.filter(shop__seller=user)
        elif user.role == 'buyer':
            return Product.objects.all()
        return Product.objects.none()

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def perform_create(self, serializer):
        if self.request.user.role != 'seller':
            raise PermissionDenied("Only sellers can create products.")
        serializer.save()

    def update(self, request, *args, **kwargs):
        product = self.get_object()
        if request.user.role != 'admin' and product.shop.seller != request.user:
            raise PermissionDenied("You can only edit your own products.")
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        if request.user.role != 'admin' and product.shop.seller != request.user:
            raise PermissionDenied("You can only delete your own products.")
        return super().destroy(request, *args, **kwargs)


class CartViewSet(viewsets.ModelViewSet):
    serializer_class = CartSerializer
    permission_classes = [IsAuthenticated, IsOwnerBuyerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Cart.objects.all()
        elif user.role == 'buyer':
            return Cart.objects.filter(buyer=user)
        return Cart.objects.none()

    def create(self, request, *args, **kwargs):
        """
        Signal already creates cart for buyer.
        If user calls create API manually, return existing cart instead of error.
        """
        if request.user.role != 'buyer':
            raise PermissionDenied("Only buyers can create carts.")

        cart, created = Cart.objects.get_or_create(buyer=request.user)
        serializer = self.get_serializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='add-item')
    def add_item(self, request, pk=None):
        cart = self.get_object()

        if cart.buyer != request.user:
            raise PermissionDenied("You can only add items to your own cart.")

        product_id = request.data.get('product')
        quantity = int(request.data.get('quantity', 1))

        if quantity <= 0:
            return Response({"error": "Quantity must be greater than 0"}, status=400)

        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({"error": "Product not found"}, status=404)

        cart_item, created = CartItem.objects.get_or_create(cart=cart, product=product)

        new_quantity = quantity if created else cart_item.quantity + quantity

        if product.stock < new_quantity:
            return Response({"error": "Not enough stock available"}, status=400)

        cart_item.quantity = new_quantity
        cart_item.save()

        return Response({
            "message": "Item added to cart successfully",
            "item": CartItemSerializer(cart_item).data
        }, status=201)

    @action(detail=True, methods=['post'], url_path='remove-item')
    def remove_item(self, request, pk=None):
        cart = self.get_object()

        if cart.buyer != request.user:
            raise PermissionDenied("You can only remove items from your own cart.")

        product_id = request.data.get('product')

        try:
            cart_item = CartItem.objects.get(cart=cart, product_id=product_id)
            cart_item.delete()
            return Response({"message": "Item removed from cart successfully"}, status=200)
        except CartItem.DoesNotExist:
            return Response({"error": "Item not found in cart"}, status=404)

    @action(detail=True, methods=['post'], url_path='update-item')
    def update_item(self, request, pk=None):
        cart = self.get_object()

        if cart.buyer != request.user:
            raise PermissionDenied("You can only update items in your own cart.")

        product_id = request.data.get('product')
        quantity = int(request.data.get('quantity', 1))

        if quantity <= 0:
            return Response({"error": "Quantity must be greater than 0"}, status=400)

        try:
            cart_item = CartItem.objects.get(cart=cart, product_id=product_id)
        except CartItem.DoesNotExist:
            return Response({"error": "Item not found in cart"}, status=404)

        if cart_item.product.stock < quantity:
            return Response({"error": "Not enough stock available"}, status=400)

        cart_item.quantity = quantity
        cart_item.save()

        return Response({
            "message": "Cart item updated successfully",
            "item": CartItemSerializer(cart_item).data
        }, status=200)


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_class = OrderFilter
    search_fields = ['status', 'buyer__username']
    ordering_fields = ['id', 'created_at', 'status']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Order.objects.all()
        elif user.role == 'buyer':
            return Order.objects.filter(buyer=user)
        elif user.role == 'seller':
            return Order.objects.filter(items__product__shop__seller=user).distinct()
        return Order.objects.none()

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        if request.user.role != 'buyer':
            raise PermissionDenied("Only buyers can place orders.")

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = serializer.validated_data.get('cart')
        coupon_code = serializer.validated_data.get('coupon_code', '').strip()

        if cart.buyer != request.user:
            raise PermissionDenied("You can only place an order for your own cart.")

        if not cart.items.exists():
            raise PermissionDenied("Cannot place order with an empty cart.")

        # Prevent placing duplicate order from same cart
        if Order.objects.filter(cart=cart).exists():
            return Response({"error": "Order has already been placed for this cart."}, status=400)

        cart_total = sum([item.product.price * item.quantity for item in cart.items.all()])
        discount_amount = Decimal('0.00')
        applied_coupon = None

        if coupon_code:
            try:
                coupon = Coupon.objects.get(code__iexact=coupon_code)
            except Coupon.DoesNotExist:
                return Response({"error": "Invalid coupon code."}, status=400)

            if coupon.expiry_date < now().date():
                return Response({"error": "Coupon has expired."}, status=400)

            used_count = Order.objects.filter(status__in=['pending', 'completed']).count()
            # basic global max use logic
            if used_count >= coupon.max_uses:
                return Response({"error": "Coupon usage limit reached."}, status=400)

            if cart_total < coupon.min_order_value:
                return Response({
                    "error": f"Minimum order value for this coupon is {coupon.min_order_value}"
                }, status=400)

            if coupon.discount_type == 'percent':
                discount_amount = (cart_total * coupon.discount_value) / Decimal('100')
            else:
                discount_amount = coupon.discount_value

            if discount_amount > cart_total:
                discount_amount = cart_total

            applied_coupon = coupon

        order = Order.objects.create(
            buyer=request.user,
            cart=cart,
            status='pending'
        )

        final_total = Decimal('0.00')

        for item in cart.items.all():
            if item.product.stock < item.quantity:
                raise PermissionDenied(f"Not enough stock for product: {item.product.name}")

            OrderItem.objects.create(
                order=order,
                product=item.product,
                quantity=item.quantity,
                price=item.product.price
            )

            item.product.stock -= item.quantity
            item.product.save()

            final_total += item.product.price * item.quantity

        final_total_after_discount = final_total - discount_amount

        # clear cart after order
        cart.items.all().delete()

        response_serializer = self.get_serializer(order)

        return Response({
            "message": "Order placed successfully",
            "order": response_serializer.data,
            "cart_total": str(cart_total),
            "discount_amount": str(discount_amount),
            "final_total": str(final_total_after_discount),
            "coupon_applied": applied_coupon.code if applied_coupon else None
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['patch'], url_path='update-status')
    def update_status(self, request, pk=None):
        """
        Sellers can update order status for orders containing their products.
        Admins can update any order.
        Valid transitions:
          pending → processing → shipped → delivered → completed
          pending/processing → cancelled
        """
        order = self.get_object()
        new_status = request.data.get('status', '').strip().lower()

        VALID_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled']
        ALLOWED_TRANSITIONS = {
            'pending': ['processing', 'cancelled'],
            'processing': ['shipped', 'cancelled'],
            'shipped': ['delivered'],
            'delivered': ['completed'],
            'completed': [],
            'cancelled': [],
        }

        if new_status not in VALID_STATUSES:
            return Response(
                {"error": f"Invalid status. Choose from: {', '.join(VALID_STATUSES)}"},
                status=400
            )

        # Check permission: seller must own at least one product in this order
        user = request.user
        if user.role == 'seller':
            seller_items = order.items.filter(product__shop__seller=user)
            if not seller_items.exists():
                raise PermissionDenied("You can only update orders containing your products.")
        elif user.role != 'admin':
            raise PermissionDenied("Only sellers or admins can update order status.")

        # Check valid transition
        allowed = ALLOWED_TRANSITIONS.get(order.status, [])
        if new_status not in allowed:
            return Response(
                {"error": f"Cannot change status from '{order.status}' to '{new_status}'. Allowed: {', '.join(allowed) if allowed else 'none (final state)'}"},
                status=400
            )

        order.status = new_status
        order.save()

        serializer = self.get_serializer(order)
        return Response({
            "message": f"Order status updated to '{new_status}'",
            "order": serializer.data
        })


class CouponViewSet(viewsets.ModelViewSet):
    serializer_class = CouponSerializer
    permission_classes = [IsAuthenticated, IsOwnerSellerOrAdmin]
    search_fields = ['code']
    ordering_fields = ['id', 'expiry_date', 'discount_value']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Coupon.objects.all()
        elif user.role == 'seller':
            return Coupon.objects.filter(created_by=user)
        return Coupon.objects.none()

    def perform_create(self, serializer):
        if self.request.user.role not in ['admin', 'seller']:
            raise PermissionDenied("Only admin or seller can create coupons.")
        serializer.save(created_by=self.request.user)