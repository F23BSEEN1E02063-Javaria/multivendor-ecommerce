document.addEventListener("DOMContentLoaded", loadOrders);

async function loadOrders() {
    const token = localStorage.getItem("access");

    if (!token) {
        window.location.href = "/login-page/";
        return;
    }

    const container = document.getElementById("ordersContainer");
    container.innerHTML = `<div class="spinner-custom"></div>`;

    try {
        const res = await fetch("/api/orders/", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (res.status === 401) {
            window.location.href = "/login-page/";
            return;
        }

        const data = await res.json();
        const orders = data.results || data;

        if (!orders.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="icon"><i class="bi bi-bag-x"></i></div>
                    <p>No orders found</p>
                    <a href="/products-page/" class="btn btn-primary-custom">
                        <i class="bi bi-bag me-1"></i> Start Shopping
                    </a>
                </div>
            `;
            return;
        }

        let html = "";

        orders.forEach((order, index) => {
            const statusClass = `status-${order.status}`;
            const date = new Date(order.created_at).toLocaleDateString('en-US', {
                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            });

            html += `
                <div class="order-card animate-in stagger-${(index % 3) + 1}">
                    <div class="order-header">
                        <div>
                            <span style="font-weight: 700; font-size: 1rem;">Order #${order.id}</span>
                            <span style="color: var(--text-muted); font-size: 0.85rem; margin-left: 1rem;">${date}</span>
                        </div>
                        <div class="d-flex align-items-center gap-3">
                            <span style="font-weight: 700; color: var(--accent);">Rs. ${order.total_order_price}</span>
                            <span class="status-badge ${statusClass}">${order.status}</span>
                        </div>
                    </div>
                    <div class="order-body">
                        ${buildStatusProgressHtml(order.status)}
                        <div class="row g-2 mt-2">
            `;

            order.items.forEach(item => {
                html += `
                    <div class="col-md-6">
                        <div class="d-flex justify-content-between align-items-center p-2" style="background: rgba(108, 92, 231, 0.03); border-radius: var(--radius-sm);">
                            <div>
                                <span style="font-weight: 600;">${item.product_name}</span>
                                <span style="color: var(--text-muted); font-size: 0.85rem;"> × ${item.quantity}</span>
                            </div>
                            <span style="font-weight: 600; color: var(--text-secondary);">Rs. ${item.price}</span>
                        </div>
                    </div>
                `;
            });

            html += `
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;

    } catch (error) {
        console.error("Orders load error:", error);
        container.innerHTML = `<div class="alert-custom alert-danger">Failed to load orders.</div>`;
    }
}

function buildStatusProgressHtml(status) {
    const STATUS_STEPS = ['pending', 'processing', 'shipped', 'delivered', 'completed'];
    let currentIdx = STATUS_STEPS.indexOf(status);
    if (status === 'cancelled') currentIdx = -1;

    let progressHtml = `<div class="d-flex align-items-center gap-1 mt-2 mb-3" style="flex-wrap: wrap;">`;
    STATUS_STEPS.forEach((step, idx) => {
        let dotColor = 'var(--text-muted)';
        let labelColor = 'var(--text-muted)';
        let opacity = '0.4';
        if (status === 'cancelled') {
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
    if (status === 'cancelled') {
        progressHtml += `
            <div class="text-center" style="min-width: 60px;">
                <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--danger); margin: 0 auto 4px;"></div>
                <div style="font-size: 0.7rem; color: var(--danger); text-transform: capitalize;">cancelled</div>
            </div>
        `;
    }
    progressHtml += `</div>`;
    return progressHtml;
}