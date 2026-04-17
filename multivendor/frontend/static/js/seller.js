document.addEventListener("DOMContentLoaded", function () {

    if (document.getElementById("productForm")) {
        document.getElementById("productForm").addEventListener("submit", createProduct);
        loadSellerShopsDropdown("productShop");
    }

    if (document.getElementById("shopForm")) {
        document.getElementById("shopForm").addEventListener("submit", createShop);
    }

    if (document.getElementById("addProductForm")) {
        document.getElementById("addProductForm").addEventListener("submit", createProductDashboard);
        loadSellerShopsDropdown("shopSelect");
    }

    if (document.getElementById("sellerShops")) {
        loadSellerDashboard();
    }
});


// =================== TOKEN HELPER ===================
function getToken() {
    const token = localStorage.getItem("access");
    if (!token) {
        showToast("Please login first", "error");
        window.location.href = "/login-page/";
        return null;
    }
    return token;
}

function handleUnauthorized(res) {
    if (res.status === 401 || res.status === 403) {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        localStorage.removeItem("user_role");
        localStorage.removeItem("username");
        window.location.href = "/login-page/";
        return true;
    }
    return false;
}


// =================== LOAD SHOPS DROPDOWN ===================
async function loadSellerShopsDropdown(selectId) {
    const token = getToken();
    if (!token) return;

    const select = document.getElementById(selectId);
    if (!select) return;

    try {
        const res = await fetch("/api/shops/", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (handleUnauthorized(res)) return;

        const data = await res.json();
        const shops = data.results || data;

        select.innerHTML = `<option value="">Select Shop</option>`;

        if (!shops.length) {
            select.innerHTML += `<option disabled>No shops found — create one first</option>`;
            return;
        }

        shops.forEach(shop => {
            select.innerHTML += `<option value="${shop.id}">${shop.name}</option>`;
        });

    } catch (error) {
        console.error("Error loading shops:", error);
    }
}


// =================== CREATE SHOP ===================
async function createShop(e) {
    e.preventDefault();

    const token = getToken();
    if (!token) return;

    const name = document.getElementById("shopName").value.trim();
    const description = document.getElementById("shopDescription").value.trim();
    const msg = document.getElementById("shopMessage");

    if (!name) {
        msg.innerHTML = `<div class="alert-custom alert-warning">Shop name is required.</div>`;
        return;
    }

    msg.innerHTML = `<div class="alert-custom alert-info"><i class="bi bi-arrow-repeat"></i> Creating shop...</div>`;

    try {
        const res = await fetch("/api/shops/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ name, description })
        });

        if (handleUnauthorized(res)) return;

        const result = await res.json();

        if (res.ok) {
            msg.innerHTML = `<div class="alert-custom alert-success"><i class="bi bi-check-circle me-1"></i> Shop "<strong>${result.name}</strong>" created successfully!</div>`;
            document.getElementById("shopForm").reset();
            showToast(`Shop "${result.name}" created! 🎉`, "success");
        } else {
            let errorMsg = "";
            for (const [key, val] of Object.entries(result)) {
                errorMsg += `<strong>${key}:</strong> ${Array.isArray(val) ? val.join(", ") : val}<br>`;
            }
            msg.innerHTML = `<div class="alert-custom alert-danger">${errorMsg}</div>`;
        }

    } catch (error) {
        console.error(error);
        msg.innerHTML = `<div class="alert-custom alert-danger">Something went wrong.</div>`;
    }
}


// =================== CREATE PRODUCT (create-product page) ===================
async function createProduct(e) {
    e.preventDefault();

    const token = getToken();
    if (!token) return;

    const shopId = document.getElementById("productShop").value;
    const msg = document.getElementById("productMessage");

    if (!shopId) {
        msg.innerHTML = `<div class="alert-custom alert-warning">Please select a shop.</div>`;
        return;
    }

    msg.innerHTML = `<div class="alert-custom alert-info"><i class="bi bi-arrow-repeat"></i> Creating product...</div>`;

    const formData = new FormData();
    formData.append("shop", shopId);
    formData.append("name", document.getElementById("productName").value.trim());
    formData.append("description", document.getElementById("productDescription").value.trim());
    formData.append("price", document.getElementById("productPrice").value);
    formData.append("stock", document.getElementById("productStock").value);

    const imageFile = document.getElementById("productImage").files[0];
    if (imageFile) formData.append("image", imageFile);

    try {
        const res = await fetch("/api/products/", {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` },
            body: formData
        });

        if (handleUnauthorized(res)) return;

        const result = await res.json();

        if (res.ok) {
            msg.innerHTML = `<div class="alert-custom alert-success"><i class="bi bi-check-circle me-1"></i> Product "<strong>${result.name}</strong>" created!</div>`;
            document.getElementById("productForm").reset();
            loadSellerShopsDropdown("productShop");
            showToast(`Product "${result.name}" added! 🎉`, "success");
        } else {
            let errorMsg = "";
            for (const [key, val] of Object.entries(result)) {
                errorMsg += `<strong>${key}:</strong> ${Array.isArray(val) ? val.join(", ") : val}<br>`;
            }
            msg.innerHTML = `<div class="alert-custom alert-danger">${errorMsg}</div>`;
        }

    } catch (error) {
        console.error(error);
        msg.innerHTML = `<div class="alert-custom alert-danger">Something went wrong.</div>`;
    }
}


// =================== CREATE PRODUCT (dashboard) ===================
async function createProductDashboard(e) {
    e.preventDefault();

    const token = getToken();
    if (!token) return;

    const shopId = document.getElementById("shopSelect").value;
    const msg = document.getElementById("productMessage");

    if (!shopId) {
        msg.innerHTML = `<div class="alert-custom alert-warning">Please select a shop first.</div>`;
        return;
    }

    msg.innerHTML = `<div class="alert-custom alert-info"><i class="bi bi-arrow-repeat"></i> Adding product...</div>`;

    const formData = new FormData();
    formData.append("shop", shopId);
    formData.append("name", document.getElementById("productName").value.trim());
    formData.append("description", document.getElementById("productDescription").value.trim());
    formData.append("price", document.getElementById("productPrice").value);
    formData.append("stock", document.getElementById("productStock").value);

    const imageFile = document.getElementById("productImage").files[0];
    if (imageFile) formData.append("image", imageFile);

    try {
        const res = await fetch("/api/products/", {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` },
            body: formData
        });

        if (handleUnauthorized(res)) return;

        const result = await res.json();

        if (res.ok) {
            msg.innerHTML = `<div class="alert-custom alert-success"><i class="bi bi-check-circle me-1"></i> Product "<strong>${result.name}</strong>" added!</div>`;
            document.getElementById("addProductForm").reset();
            loadSellerDashboard();
            loadSellerShopsDropdown("shopSelect");
            showToast(`Product "${result.name}" added! 🎉`, "success");
        } else {
            let errorMsg = "";
            for (const [key, val] of Object.entries(result)) {
                errorMsg += `<strong>${key}:</strong> ${Array.isArray(val) ? val.join(", ") : val}<br>`;
            }
            msg.innerHTML = `<div class="alert-custom alert-danger">${errorMsg}</div>`;
        }

    } catch (error) {
        console.error(error);
        msg.innerHTML = `<div class="alert-custom alert-danger">Something went wrong.</div>`;
    }
}


// =================== LOAD SELLER DASHBOARD ===================
async function loadSellerDashboard() {
    const token = getToken();
    if (!token) return;

    try {
        // -------- Load Shops --------
        const shopRes = await fetch("/api/shops/", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (handleUnauthorized(shopRes)) return;

        const shopData = await shopRes.json();
        const shops = shopData.results || shopData;

        // Update stat
        const statShops = document.getElementById("statShops");
        if (statShops) statShops.textContent = shops.length;

        let shopHtml = `<div class="list-group list-group-custom">`;
        shops.forEach(shop => {
            shopHtml += `
                <div class="list-group-item d-flex justify-content-between align-items-center">
                    <div>
                        <i class="bi bi-shop me-2" style="color: var(--success);"></i>
                        <strong>${shop.name}</strong>
                        ${shop.description ? `<span style="color: var(--text-muted);"> — ${shop.description}</span>` : ""}
                    </div>
                    <button class="btn btn-danger-custom btn-sm-custom" onclick="deleteShop(${shop.id})">
                        <i class="bi bi-trash3 me-1"></i> Delete
                    </button>
                </div>
            `;
        });
        shopHtml += `</div>`;

        document.getElementById("sellerShops").innerHTML =
            shops.length ? shopHtml : `
                <div class="empty-state" style="padding: 2rem;">
                    <p style="margin-bottom: 0.75rem;"><i class="bi bi-shop" style="font-size: 2rem; opacity: 0.3;"></i></p>
                    <p>No shops yet</p>
                    <a href="/create-shop-page/" class="btn btn-primary-custom btn-sm-custom">Create Your First Shop</a>
                </div>
            `;

        // -------- Load Products --------
        const productRes = await fetch("/api/products/", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (handleUnauthorized(productRes)) return;

        const productData = await productRes.json();
        const products = productData.results || productData;

        // Update stat
        const statProducts = document.getElementById("statProducts");
        if (statProducts) statProducts.textContent = products.length;

        let productHtml = "";
        products.forEach(product => {
            const stockClass = product.stock > 5 ? 'in-stock' : product.stock > 0 ? 'low-stock' : 'out-of-stock';

            productHtml += `
                <div class="col-md-4 col-lg-3">
                    <div class="product-card">
                        <img src="${product.image ? product.image : 'https://placehold.co/400x250/1A1A2E/6C5CE7?text=No+Image'}" class="product-img" alt="${product.name}">
                        <div class="card-body">
                            <h5>${product.name}</h5>
                            <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 0.5rem;">${product.description || ""}</p>
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="price-tag">Rs. ${product.price}</span>
                                <span class="stock-badge ${stockClass}">${product.stock} in stock</span>
                            </div>
                            <button class="btn btn-danger-custom w-100 btn-sm-custom" onclick="deleteProduct(${product.id})">
                                <i class="bi bi-trash3 me-1"></i> Delete
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });

        document.getElementById("sellerProducts").innerHTML =
            products.length ? productHtml : `
                <div class="col-12">
                    <div class="empty-state" style="padding: 2rem;">
                        <p><i class="bi bi-box-seam" style="font-size: 2rem; opacity: 0.3;"></i></p>
                        <p>No products yet</p>
                    </div>
                </div>
            `;

        // -------- Load Orders --------
        const orderRes = await fetch("/api/orders/", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (!handleUnauthorized(orderRes)) {
            const orderData = await orderRes.json();
            const orders = orderData.results || orderData;

            const statOrders = document.getElementById("statOrders");
            if (statOrders) statOrders.textContent = orders.length;

            let totalRevenue = 0;
            let orderHtml = "";

            const ALLOWED_TRANSITIONS = {
                'pending': ['processing', 'cancelled'],
                'processing': ['shipped', 'cancelled'],
                'shipped': ['delivered'],
                'delivered': ['completed'],
                'completed': [],
                'cancelled': [],
            };

            const STATUS_STEPS = ['pending', 'processing', 'shipped', 'delivered', 'completed'];

            orders.forEach(order => {
                totalRevenue += parseFloat(order.total_order_price || 0);
                const statusClass = `status-${order.status}`;
                const date = new Date(order.created_at).toLocaleDateString('en-US', {
                    year: 'numeric', month: 'short', day: 'numeric'
                });

                const nextStatuses = ALLOWED_TRANSITIONS[order.status] || [];
                const isFinal = nextStatuses.length === 0;

                // Build status progress bar
                let currentIdx = STATUS_STEPS.indexOf(order.status);
                if (order.status === 'cancelled') currentIdx = -1;

                let progressHtml = `<div class="d-flex align-items-center gap-1 mt-2 mb-2" style="flex-wrap: wrap;">`;
                STATUS_STEPS.forEach((step, idx) => {
                    let dotColor = 'var(--text-muted)';
                    let labelColor = 'var(--text-muted)';
                    let opacity = '0.4';
                    if (order.status === 'cancelled') {
                        dotColor = 'var(--danger)';
                        opacity = '0.3';
                    } else if (idx < currentIdx) {
                        dotColor = 'var(--success)';
                        opacity = '1';
                        labelColor = 'var(--success)';
                    } else if (idx === currentIdx) {
                        dotColor = 'var(--primary-light)';
                        opacity = '1';
                        labelColor = 'var(--primary-light)';
                    }
                    progressHtml += `
                        <div class="text-center" style="flex: 1; min-width: 60px;">
                            <div style="width: 12px; height: 12px; border-radius: 50%; background: ${dotColor}; opacity: ${opacity}; margin: 0 auto 4px;"></div>
                            <div style="font-size: 0.7rem; color: ${labelColor}; opacity: ${opacity}; text-transform: capitalize;">${step}</div>
                        </div>
                        ${idx < STATUS_STEPS.length - 1 ? `<div style="flex: 0.5; height: 2px; background: ${idx < currentIdx ? 'var(--success)' : 'var(--border)'}; margin-top: -14px;"></div>` : ''}
                    `;
                });
                if (order.status === 'cancelled') {
                    progressHtml += `
                        <div class="text-center" style="min-width: 60px;">
                            <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--danger); margin: 0 auto 4px;"></div>
                            <div style="font-size: 0.7rem; color: var(--danger); text-transform: capitalize;">cancelled</div>
                        </div>
                    `;
                }
                progressHtml += `</div>`;

                // Build status change dropdown
                let statusControlHtml = '';
                if (!isFinal) {
                    statusControlHtml = `
                        <div class="d-flex align-items-center gap-2 mt-2">
                            <label style="font-size: 0.8rem; color: var(--text-secondary); white-space: nowrap;">Update Status:</label>
                            <select class="form-select form-select-custom" 
                                    style="max-width: 180px; padding: 0.3rem 0.6rem; font-size: 0.85rem;" 
                                    id="statusSelect_${order.id}" 
                                    onchange="updateOrderStatus(${order.id}, this.value)">
                                <option value="">— Select —</option>
                                ${nextStatuses.map(s => `<option value="${s}" style="text-transform: capitalize;">${s.charAt(0).toUpperCase() + s.slice(1)}</option>`).join('')}
                            </select>
                            <span id="statusMsg_${order.id}" style="font-size: 0.8rem;"></span>
                        </div>
                    `;
                } else {
                    statusControlHtml = `
                        <div class="mt-2" style="font-size: 0.8rem; color: var(--text-muted);">
                            <i class="bi bi-${order.status === 'completed' ? 'check-circle-fill' : 'x-circle-fill'} me-1" 
                               style="color: ${order.status === 'completed' ? 'var(--success)' : 'var(--danger)'};"></i>
                            ${order.status === 'completed' ? 'Order completed' : 'Order cancelled'} — no further updates
                        </div>
                    `;
                }

                orderHtml += `
                    <div class="order-card">
                        <div class="order-header">
                            <div>
                                <span style="font-weight: 700;">Order #${order.id}</span>
                                <span style="color: var(--text-muted); font-size: 0.85rem; margin-left: 0.75rem;">${date}</span>
                                <span style="color: var(--text-muted); font-size: 0.85rem; margin-left: 0.75rem;">by ${order.buyer_name}</span>
                            </div>
                            <div class="d-flex align-items-center gap-2">
                                <span style="font-weight: 700; color: var(--accent);">Rs. ${order.total_order_price}</span>
                                <span class="status-badge ${statusClass}">${order.status}</span>
                            </div>
                        </div>
                        <div class="order-body">
                            ${progressHtml}
                            <div class="d-flex flex-wrap gap-2 mt-2">
                                ${order.items.map(item => `
                                    <span style="background: rgba(108, 92, 231, 0.05); padding: 0.25rem 0.75rem; border-radius: var(--radius-xl); font-size: 0.85rem;">
                                        ${item.product_name} × ${item.quantity}
                                    </span>
                                `).join('')}
                            </div>
                            ${statusControlHtml}
                        </div>
                    </div>
                `;
            });

            const statRevenue = document.getElementById("statRevenue");
            if (statRevenue) statRevenue.textContent = totalRevenue.toFixed(0);

            const sellerOrders = document.getElementById("sellerOrders");
            if (sellerOrders) {
                sellerOrders.innerHTML = orders.length ? orderHtml : `
                    <div class="empty-state" style="padding: 2rem;">
                        <p><i class="bi bi-receipt" style="font-size: 2rem; opacity: 0.3;"></i></p>
                        <p>No orders yet</p>
                    </div>
                `;
            }
        }

    } catch (error) {
        console.error(error);
    }
}


// =================== DELETE SHOP ===================
async function deleteShop(shopId) {
    const token = getToken();
    if (!token) return;

    if (!confirm("Are you sure you want to delete this shop? All products in this shop will also be deleted.")) return;

    const res = await fetch(`/api/shops/${shopId}/`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
    });

    if (handleUnauthorized(res)) return;

    if (res.ok) {
        showToast("Shop deleted", "info");
        loadSellerDashboard();
        loadSellerShopsDropdown("shopSelect");
    } else {
        showToast("Failed to delete shop.", "error");
    }
}


// =================== DELETE PRODUCT ===================
async function deleteProduct(productId) {
    const token = getToken();
    if (!token) return;

    if (!confirm("Are you sure you want to delete this product?")) return;

    const res = await fetch(`/api/products/${productId}/`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
    });

    if (handleUnauthorized(res)) return;

    if (res.ok) {
        showToast("Product deleted", "info");
        loadSellerDashboard();
    } else {
        showToast("Failed to delete product.", "error");
    }
}


// =================== UPDATE ORDER STATUS ===================
async function updateOrderStatus(orderId, newStatus) {
    if (!newStatus) return;

    const token = getToken();
    if (!token) return;

    const msgEl = document.getElementById(`statusMsg_${orderId}`);
    if (msgEl) msgEl.innerHTML = `<span style="color: var(--info);"><i class="bi bi-arrow-repeat"></i> Updating...</span>`;

    try {
        const res = await fetch(`/api/orders/${orderId}/update-status/`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ status: newStatus })
        });

        if (handleUnauthorized(res)) return;

        const result = await res.json();

        if (res.ok) {
            showToast(`Order #${orderId} → ${newStatus} ✓`, "success");
            // Reload the dashboard to reflect the new state
            loadSellerDashboard();
        } else {
            showToast(result.error || "Failed to update status", "error");
            if (msgEl) msgEl.innerHTML = `<span style="color: var(--danger);">${result.error || "Error"}</span>`;
            // Reset dropdown
            const selectEl = document.getElementById(`statusSelect_${orderId}`);
            if (selectEl) selectEl.value = "";
        }
    } catch (error) {
        console.error("Status update error:", error);
        showToast("Something went wrong.", "error");
        if (msgEl) msgEl.innerHTML = `<span style="color: var(--danger);">Error</span>`;
    }
}
