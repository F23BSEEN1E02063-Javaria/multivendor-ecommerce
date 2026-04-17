document.addEventListener("DOMContentLoaded", () => {
    loadProducts();

    // Allow Enter key in search
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
        searchInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") loadProducts();
        });
    }
});

async function loadProducts() {
    const token = localStorage.getItem("access");
    const search = document.getElementById("searchInput")?.value || "";

    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const container = document.getElementById("productsContainer");
    container.innerHTML = `<div class="col-12"><div class="spinner-custom"></div></div>`;

    try {
        const response = await fetch(`/api/products/?search=${encodeURIComponent(search)}`, { headers });

        if (response.status === 401) {
            // Products require auth — show a message with login link
            container.innerHTML = `
                <div class="col-12">
                    <div class="empty-state">
                        <div class="icon"><i class="bi bi-lock"></i></div>
                        <p>Please login to browse products</p>
                        <a href="/login-page/" class="btn btn-primary-custom">
                            <i class="bi bi-box-arrow-in-right me-1"></i> Login
                        </a>
                        <a href="/register-page/" class="btn btn-outline-custom ms-2">Register</a>
                    </div>
                </div>
            `;
            return;
        }

        const data = await response.json();
        const products = data.results || data;
        container.innerHTML = "";

        if (!products.length) {
            container.innerHTML = `
                <div class="col-12">
                    <div class="empty-state">
                        <div class="icon"><i class="bi bi-box-seam"></i></div>
                        <p>No products found</p>
                        ${search ? `<button class="btn btn-outline-custom" onclick="document.getElementById('searchInput').value=''; loadProducts();">Clear Search</button>` : ''}
                    </div>
                </div>
            `;
            return;
        }

        const role = localStorage.getItem("user_role");

        products.forEach((product, index) => {
            const stockClass = product.stock > 5 ? 'in-stock' : product.stock > 0 ? 'low-stock' : 'out-of-stock';
            const stockText = product.stock > 5 ? `${product.stock} in stock` : product.stock > 0 ? `Only ${product.stock} left` : 'Out of stock';

            container.innerHTML += `
                <div class="col-md-4 col-lg-3 animate-in stagger-${(index % 3) + 1}">
                    <div class="product-card">
                        <img src="${product.image ? product.image : 'https://placehold.co/400x250/1A1A2E/6C5CE7?text=No+Image'}"
                             class="product-img" alt="${product.name}">
                        <div class="card-body">
                            <h5>${product.name}</h5>
                            <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 0.75rem; min-height: 40px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                                ${product.description || "No description"}
                            </p>
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="seller-info"><i class="bi bi-shop me-1"></i>${product.shop_name}</span>
                                <span class="stock-badge ${stockClass}">${stockText}</span>
                            </div>
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <span class="price-tag">Rs. ${product.price}</span>
                                <span class="seller-info"><i class="bi bi-person me-1"></i>${product.seller_name}</span>
                            </div>
                            <div style="margin-top: auto;">
                                ${(role === "buyer" || !role) && product.stock > 0 ? `
                                    <button class="btn btn-primary-custom w-100 btn-sm-custom" onclick="addToCart(${product.id})">
                                        <i class="bi bi-cart-plus me-1"></i> Add to Cart
                                    </button>
                                ` : product.stock <= 0 ? `
                                    <button class="btn btn-outline-custom w-100 btn-sm-custom" disabled>Out of Stock</button>
                                ` : ""}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
    } catch (error) {
        console.error("Error loading products:", error);
        container.innerHTML = `
            <div class="col-12">
                <div class="alert-custom alert-danger">Failed to load products. Please try again.</div>
            </div>
        `;
    }
}

async function addToCart(productId) {
    const token = localStorage.getItem("access");

    if (!token) {
        window.location.href = "/login-page/";
        return;
    }

    const role = localStorage.getItem("user_role");
    if (role && role !== "buyer") {
        showToast("Only buyers can add items to cart.", "error");
        return;
    }

    try {
        // Get buyer's cart
        const cartRes = await fetch("/api/carts/", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        const cartData = await cartRes.json();
        const carts = cartData.results || cartData;

        if (!carts.length) {
            showToast("Cart not found. Please contact support.", "error");
            return;
        }

        const cartId = carts[0].id;

        const res = await fetch(`/api/carts/${cartId}/add-item/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ product: productId, quantity: 1 })
        });

        const result = await res.json();

        if (res.ok) {
            showToast("Item added to cart! 🛒", "success");
            // Update cart badge
            if (typeof updateCartBadge === 'function') updateCartBadge();
        } else {
            showToast(result.error || "Failed to add item to cart.", "error");
        }
    } catch (error) {
        console.error("Add to cart error:", error);
        showToast("Something went wrong.", "error");
    }
}
