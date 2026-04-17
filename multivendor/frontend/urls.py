from django.urls import path
from .views import (
    home_page,
    login_page,
    register_page,
    profile_page,
    products_page,
    cart_page,
    orders_page,
    seller_dashboard_page,
    create_shop_page,
    create_product_page,
    checkout_page,
)

urlpatterns = [
    path('', home_page, name='home'),
    path('login-page/', login_page, name='login_page'),
    path('register-page/', register_page, name='register_page'),
    path('profile-page/', profile_page, name='profile_page'),
    path('products-page/', products_page, name='products_page'),
    path('cart-page/', cart_page, name='cart_page'),
    path('orders-page/', orders_page, name='orders_page'),
    path('seller-dashboard/', seller_dashboard_page, name='seller_dashboard'),
    path('create-shop-page/', create_shop_page, name='create_shop_page'),
    path('create-product-page/', create_product_page, name='create_product_page'),
    path('checkout/', checkout_page, name='checkout_page'),
]