const API_BASE = "/api";

// =================== TOAST SYSTEM ===================
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast-custom ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// =================== TOKEN HELPERS ===================
function getToken() {
    return localStorage.getItem("access");
}

function getHeaders(withContentType = true) {
    const token = getToken();
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (withContentType) headers["Content-Type"] = "application/json";
    return headers;
}

async function refreshToken() {
    const refresh = localStorage.getItem("refresh");
    if (!refresh) return false;

    try {
        const res = await fetch(`${API_BASE}/token/refresh/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh })
        });

        if (res.ok) {
            const data = await res.json();
            localStorage.setItem("access", data.access);
            if (data.refresh) localStorage.setItem("refresh", data.refresh);
            return true;
        }
    } catch (e) {
        console.error("Token refresh failed:", e);
    }
    return false;
}

async function authFetch(url, options = {}) {
    let token = getToken();
    if (!options.headers) options.headers = {};
    if (token) options.headers["Authorization"] = `Bearer ${token}`;

    let res = await fetch(url, options);

    if (res.status === 401) {
        const refreshed = await refreshToken();
        if (refreshed) {
            token = getToken();
            options.headers["Authorization"] = `Bearer ${token}`;
            res = await fetch(url, options);
        } else {
            logoutUser();
            return null;
        }
    }

    return res;
}

// =================== LOGOUT ===================
function logoutUser() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("user_role");
    localStorage.removeItem("username");
    window.location.href = "/login-page/";
}

// =================== NAVBAR STATE ===================
function updateNavbar() {
    const token = getToken();
    const role = localStorage.getItem("user_role");
    const username = localStorage.getItem("username");

    const authLinks = document.getElementById("authLinks");
    const userLinks = document.getElementById("userLinks");
    const navUsername = document.getElementById("navUsername");

    // Role-based nav items
    const buyerItems = document.querySelectorAll(".nav-buyer-only");
    const sellerItems = document.querySelectorAll(".nav-seller-only");

    if (token && role) {
        if (authLinks) authLinks.classList.add("d-none");
        if (userLinks) userLinks.classList.remove("d-none");
        if (navUsername) navUsername.textContent = username || "User";

        buyerItems.forEach(el => {
            if (role === 'buyer') el.classList.remove("d-none");
            else el.classList.add("d-none");
        });

        sellerItems.forEach(el => {
            if (role === 'seller') el.classList.remove("d-none");
            else el.classList.add("d-none");
        });

        // Update cart count for buyers
        if (role === 'buyer') updateCartBadge();
    } else {
        if (authLinks) authLinks.classList.remove("d-none");
        if (userLinks) userLinks.classList.add("d-none");
        buyerItems.forEach(el => el.classList.add("d-none"));
        sellerItems.forEach(el => el.classList.add("d-none"));
    }
}

async function updateCartBadge() {
    try {
        const res = await authFetch("/api/carts/");
        if (!res || !res.ok) return;

        const data = await res.json();
        const carts = data.results || data;
        if (!carts.length) return;

        const count = carts[0].items ? carts[0].items.length : 0;
        const badge = document.getElementById("cartCount");
        if (badge) {
            if (count > 0) {
                badge.textContent = count;
                badge.classList.remove("d-none");
            } else {
                badge.classList.add("d-none");
            }
        }
    } catch (e) {
        // silent fail
    }
}

// =================== PROFILE PAGE ===================
async function loadProfile() {
    const profileContainer = document.getElementById("profileData");
    if (!profileContainer) return;

    const token = getToken();
    if (!token) {
        window.location.href = "/login-page/";
        return;
    }

    profileContainer.innerHTML = `<div class="spinner-custom"></div>`;

    try {
        const res = await authFetch(`${API_BASE}/profile/`);
        if (!res || !res.ok) {
            profileContainer.innerHTML = `<div class="alert-custom alert-danger">Failed to load profile.</div>`;
            return;
        }

        const user = await res.json();

        const roleClass = `role-${user.role}`;
        const initial = (user.username || "U").charAt(0).toUpperCase();

        profileContainer.innerHTML = `
            <div class="profile-card animate-in">
                <div class="profile-avatar">${initial}</div>
                <div class="profile-name">${user.username}</div>
                <div class="profile-email">${user.email || 'No email provided'}</div>
                <span class="profile-role-badge ${roleClass}">${user.role}</span>
                
                <div class="mt-4 pt-3" style="border-top: 1px solid var(--border);">
                    <div class="row g-3 text-start" style="max-width: 400px; margin: 0 auto;">
                        <div class="col-6">
                            <div style="color: var(--text-muted); font-size: 0.8rem;">User ID</div>
                            <div style="font-weight: 600;">#${user.id}</div>
                        </div>
                        <div class="col-6">
                            <div style="color: var(--text-muted); font-size: 0.8rem;">Role</div>
                            <div style="font-weight: 600; text-transform: capitalize;">${user.role}</div>
                        </div>
                    </div>
                </div>

                <div class="mt-4">
                    ${user.role === 'seller' ? `
                        <a href="/seller-dashboard/" class="btn btn-primary-custom me-2"><i class="bi bi-speedometer2 me-1"></i> Go to Dashboard</a>
                        <a href="/create-shop-page/" class="btn btn-outline-custom"><i class="bi bi-plus-lg me-1"></i> Create Shop</a>
                    ` : user.role === 'buyer' ? `
                        <a href="/products-page/" class="btn btn-primary-custom me-2"><i class="bi bi-bag me-1"></i> Browse Products</a>
                        <a href="/orders-page/" class="btn btn-outline-custom"><i class="bi bi-receipt me-1"></i> My Orders</a>
                    ` : `
                        <a href="/admin/" class="btn btn-primary-custom"><i class="bi bi-gear me-1"></i> Admin Panel</a>
                    `}
                </div>
            </div>
        `;
    } catch (error) {
        console.error("Profile load error:", error);
        profileContainer.innerHTML = `<div class="alert-custom alert-danger">Something went wrong loading your profile.</div>`;
    }
}

// =================== DOM LOADED ===================
document.addEventListener("DOMContentLoaded", function () {

    // Update navbar
    updateNavbar();

    // Load profile if on profile page
    if (document.getElementById("profileData")) {
        loadProfile();
    }

    // -------- Register Form ----------
    const registerForm = document.getElementById("registerForm");
    if (registerForm) {
        registerForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            const data = {
                username: document.getElementById("username").value.trim(),
                email: document.getElementById("email").value.trim(),
                password: document.getElementById("password").value.trim(),
                role: document.getElementById("role").value
            };

            const msg = document.getElementById("registerMessage");
            msg.innerHTML = `<div class="alert-custom alert-info"><i class="bi bi-arrow-repeat"></i> Creating your account...</div>`;

            try {
                const response = await fetch(`${API_BASE}/register/`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data)
                });

                const result = await response.json();

                if (response.ok) {
                    localStorage.setItem("access", result.access);
                    localStorage.setItem("refresh", result.refresh);
                    localStorage.setItem("user_role", result.user.role);
                    localStorage.setItem("username", result.user.username);

                    msg.innerHTML = `<div class="alert-custom alert-success"><i class="bi bi-check-circle me-1"></i> ${result.message} Redirecting...</div>`;

                    setTimeout(() => {
                        if (result.user.role === "seller") {
                            window.location.href = "/seller-dashboard/";
                        } else {
                            window.location.href = "/products-page/";
                        }
                    }, 1000);
                } else {
                    let errorMsg = "";
                    for (const [key, val] of Object.entries(result)) {
                        errorMsg += `<strong>${key}:</strong> ${Array.isArray(val) ? val.join(", ") : val}<br>`;
                    }
                    msg.innerHTML = `<div class="alert-custom alert-danger">${errorMsg}</div>`;
                }
            } catch (error) {
                console.error(error);
                msg.innerHTML = `<div class="alert-custom alert-danger">Something went wrong. Please try again.</div>`;
            }
        });
    }

    // -------- Login Form ----------
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
        loginForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            const data = {
                username: document.getElementById("loginUsername").value.trim(),
                password: document.getElementById("loginPassword").value.trim()
            };

            const msg = document.getElementById("loginMessage");
            msg.innerHTML = `<div class="alert-custom alert-info"><i class="bi bi-arrow-repeat"></i> Logging in...</div>`;

            try {
                const response = await fetch(`${API_BASE}/login/`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data)
                });

                const result = await response.json();

                if (response.ok) {
                    localStorage.setItem("access", result.access);
                    localStorage.setItem("refresh", result.refresh);

                    // Fetch user profile to get role
                    const profileRes = await fetch(`${API_BASE}/profile/`, {
                        headers: { "Authorization": `Bearer ${result.access}` }
                    });

                    const profileData = await profileRes.json();
                    localStorage.setItem("user_role", profileData.role);
                    localStorage.setItem("username", profileData.username);

                    msg.innerHTML = `<div class="alert-custom alert-success"><i class="bi bi-check-circle me-1"></i> Login successful! Redirecting...</div>`;

                    setTimeout(() => {
                        if (profileData.role === "seller") {
                            window.location.href = "/seller-dashboard/";
                        } else if (profileData.role === "admin") {
                            window.location.href = "/admin/";
                        } else {
                            window.location.href = "/products-page/";
                        }
                    }, 1000);
                } else {
                    msg.innerHTML = `<div class="alert-custom alert-danger"><i class="bi bi-x-circle me-1"></i> Invalid username or password.</div>`;
                }
            } catch (error) {
                console.error(error);
                msg.innerHTML = `<div class="alert-custom alert-danger">Something went wrong. Please try again.</div>`;
            }
        });
    }
});
