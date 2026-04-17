from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'


class IsSeller(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'seller'


class IsBuyer(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'buyer'


class IsAdminOrSellerReadOnly(BasePermission):
    """
    Admin full access.
    Seller full access.
    Buyer only read-only access.
    """
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        if request.user.role in ['admin', 'seller']:
            return True

        if request.user.role == 'buyer' and request.method in SAFE_METHODS:
            return True

        return False


class IsOwnerSellerOrAdmin(BasePermission):
    """
    Admin can access all.
    Seller can access only their own shop/product/coupon.
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        if request.user.role == 'admin':
            return True

        if hasattr(obj, 'seller'):
            return obj.seller == request.user

        if hasattr(obj, 'shop'):
            return obj.shop.seller == request.user

        if hasattr(obj, 'created_by'):
            return obj.created_by == request.user

        return False


class IsOwnerBuyerOrAdmin(BasePermission):
    """
    Admin can access all.
    Buyer can access only their own cart/order.
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        if request.user.role == 'admin':
            return True

        if hasattr(obj, 'buyer'):
            return obj.buyer == request.user

        return False