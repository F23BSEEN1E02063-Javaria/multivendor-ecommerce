from django.shortcuts import render


def home_page(request):
    return render(request, 'home.html')


def login_page(request):
    return render(request, 'login.html')


def register_page(request):
    return render(request, 'register.html')


def profile_page(request):
    return render(request, 'profile.html')


def products_page(request):
    return render(request, 'products.html')


def cart_page(request):
    return render(request, 'cart.html')


def orders_page(request):
    return render(request, 'orders.html')


def seller_dashboard_page(request):
    return render(request, 'seller-dashboard.html')


def create_shop_page(request):
    return render(request, 'create-shop.html')


def create_product_page(request):
    return render(request, 'create-product.html')


def checkout_page(request):
    return render(request, 'checkout.html')
