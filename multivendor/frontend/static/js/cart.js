document.addEventListener("DOMContentLoaded", loadCart);

async function loadCart() {
    const token = localStorage.getItem("access");

    if (!token) {
        window.location.href = "/login-page/";
        return;
    }

    const cartContainer = document.getElementById("cartContainer");
    const checkoutSummary = document.getElementById("checkoutSummary");
    cartContainer.innerHTML = `<div class="spinner-custom"></div>`;

    try {
        const cartRes = await fetch("/api/carts/", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (cartRes.status === 401) {
            window.location.href = "/login-page/";
            return;
        }

        const cartData = await cartRes.json();
        const carts = cartData.results || cartData;

        if (!carts.length || !carts[0].items || !carts[0].items.length) {
            cartContainer.innerHTML = `
                <div class="empty-state">
                    <div class="icon"><i class="bi bi-cart-x"></i></div>
                    <p>Your cart is empty</p>
                    <a href="/products-page/" class="btn btn-primary-custom">
                        <i class="bi bi-bag me-1"></i> Browse Products
                    </a>
                </div>
            `;
            if (checkoutSummary) checkoutSummary.style.display = "none";
            return;
        }

        const cart = carts[0];
        window.currentCartId = cart.id;

        let html = `
            <table class="table table-custom w-100">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Price</th>
                        <th>Qty</th>
                        <th>Subtotal</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
        `;

        let totalItems = 0;
        let totalPrice = 0;

        cart.items.forEach(item => {
            const subtotal = parseFloat(item.subtotal || (item.product_price * item.quantity));
            totalItems += item.quantity;
            totalPrice += subtotal;

            html += `
                <tr>
                    <td>
                        <div style="font-weight: 600;">${item.product_name}</div>
                    </td>
                    <td style="color: var(--text-secondary);">Rs. ${item.product_price}</td>
                    <td>
                        <input type="number" min="1" value="${item.quantity}" class="qty-input"
                            onchange="updateCartItem(${cart.id}, ${item.product}, this.value)">
                    </td>
                    <td style="font-weight: 600; color: var(--accent);">Rs. ${subtotal.toFixed(2)}</td>
                    <td>
                        <button class="btn btn-danger-custom btn-sm-custom" onclick="removeCartItem(${cart.id}, ${item.product})">
                            <i class="bi bi-trash3"></i>
                        </button>
                    </td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
        `;

        cartContainer.innerHTML = html;

        // Show checkout summary
        if (checkoutSummary) {
            checkoutSummary.style.display = "block";
            const checkoutDetails = document.getElementById("checkoutDetails");
            checkoutDetails.innerHTML = `
                <div class="checkout-row">
                    <span style="color: var(--text-secondary);">Items</span>
                    <span>${totalItems}</span>
                </div>
                <div class="checkout-row">
                    <span style="color: var(--text-secondary);">Subtotal</span>
                    <span>Rs. ${totalPrice.toFixed(2)}</span>
                </div>
                <div class="checkout-row">
                    <span style="color: var(--text-secondary);">Shipping</span>
                    <span style="color: var(--success);">Free</span>
                </div>
                <div class="checkout-row total">
                    <span>Total</span>
                    <span>Rs. ${totalPrice.toFixed(2)}</span>
                </div>
            `;
        }

    } catch (error) {
        console.error("Cart load error:", error);
        cartContainer.innerHTML = `<div class="alert-custom alert-danger">Failed to load cart.</div>`;
    }
}

async function removeCartItem(cartId, productId) {
    const token = localStorage.getItem("access");

    const res = await fetch(`/api/carts/${cartId}/remove-item/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ product: productId })
    });

    if (res.ok) {
        showToast("Item removed from cart", "info");
        loadCart();
        if (typeof updateCartBadge === 'function') updateCartBadge();
    } else {
        showToast("Failed to remove item", "error");
    }
}

async function updateCartItem(cartId, productId, quantity) {
    const token = localStorage.getItem("access");

    const res = await fetch(`/api/carts/${cartId}/update-item/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            product: productId,
            quantity: parseInt(quantity)
        })
    });

    if (res.ok) {
        loadCart();
    } else {
        const result = await res.json();
        showToast(result.error || "Failed to update cart", "error");
    }
}

async function placeOrder() {
    const token = localStorage.getItem("access");
    const couponCode = document.getElementById("couponCode")?.value || "";
    const msg = document.getElementById("orderMessage");

    msg.innerHTML = `<div class="alert-custom alert-info"><i class="bi bi-arrow-repeat"></i> Processing order...</div>`;

    try {
        const res = await fetch("/api/orders/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                cart: window.currentCartId,
                coupon_code: couponCode
            })
        });

        const result = await res.json();

        if (res.ok) {
            msg.innerHTML = `
                <div class="alert-custom alert-success">
                    <strong><i class="bi bi-check-circle me-1"></i> ${result.message}</strong><br>
                    <div class="mt-2" style="font-size: 0.85rem;">
                        Cart Total: Rs. ${result.cart_total}<br>
                        Discount: Rs. ${result.discount_amount}<br>
                        <strong>Final Total: Rs. ${result.final_total}</strong><br>
                        Coupon: ${result.coupon_applied || "None"}
                    </div>
                    <a href="/orders-page/" class="btn btn-primary-custom btn-sm-custom mt-2">
                        <i class="bi bi-receipt me-1"></i> View Orders
                    </a>
                </div>
            `;
            showToast("Order placed successfully! 🎉", "success");
            loadCart();
            if (typeof updateCartBadge === 'function') updateCartBadge();
        } else {
            msg.innerHTML = `<div class="alert-custom alert-danger"><i class="bi bi-x-circle me-1"></i> ${result.error || "Order failed"}</div>`;
        }
    } catch (error) {
        console.error("Order error:", error);
        msg.innerHTML = `<div class="alert-custom alert-danger">Something went wrong. Please try again.</div>`;
    }
}