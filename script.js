/* ==========================================================
   Maison Ondine: product data, cart, and WhatsApp ordering
   ========================================================== */

// CHANGE THIS to your client's WhatsApp number (country code, no + or spaces)
const WHATSAPP_NUMBER = "923001234567";
const CURRENCY = "$";

const products = [
  { id: 1, name: "Camel Wool Overcoat", category: "outerwear", price: 245, art: "art--cream", label: "Coat" },
  { id: 2, name: "Structured Shell Jacket", category: "outerwear", price: 180, art: "art--emerald", label: "Shell" },
  { id: 3, name: "Merino Cable Knit", category: "knitwear", price: 96, art: "art--clay", label: "Knit" },
  { id: 4, name: "Brushed Cotton Turtleneck", category: "knitwear", price: 68, art: "art--gold", label: "Neck" },
  { id: 5, name: "Tailored Wool Blazer", category: "tailoring", price: 210, art: "art--emerald", label: "Blazer" },
  { id: 6, name: "Pleated Linen Trousers", category: "tailoring", price: 120, art: "art--cream", label: "Trouser" }
];

const cart = new Map(); // productId -> quantity

/* ---------- Helpers ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const formatPrice = (n) => `${CURRENCY}${n.toLocaleString()}`;

/* ---------- Render products ---------- */
function renderProducts() {
  const grid = $("#productGrid");
  grid.innerHTML = products.map((p, i) => `
    <article class="product" data-category="${p.category}" style="transition-delay:${i * 80}ms">
      <div class="product__art ${p.art}"><span>${p.label}</span></div>
      <div class="product__body">
        <p class="product__cat">${p.category}</p>
        <h3 class="product__name">${p.name}</h3>
        <p class="product__desc">Made from natural fibres, cut for a relaxed, lasting fit.</p>
        <div class="product__row">
          <span class="price">${formatPrice(p.price)}</span>
          <button class="add-btn" data-id="${p.id}">Add to bag</button>
        </div>
      </div>
    </article>
  `).join("");

  // Stagger-in animation using IntersectionObserver
  const cards = grid.querySelectorAll(".product");
  observeReveal(cards, "in-view");
}

/* ---------- Filters ---------- */
function setupFilters() {
  $$(".filter").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".filter").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;
      $$(".product").forEach((card) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("hidden", !match);
      });
    });
  });
}

/* ---------- Cart ---------- */
function addToCart(id, btn) {
  cart.set(id, (cart.get(id) || 0) + 1);
  renderCart();
  bumpCount();
  if (btn) {
    btn.textContent = "Added";
    btn.classList.add("added");
    setTimeout(() => {
      btn.textContent = "Add to bag";
      btn.classList.remove("added");
    }, 1200);
  }
  showToast("Added to your bag");
}

function changeQty(id, delta) {
  const next = (cart.get(id) || 0) + delta;
  if (next <= 0) cart.delete(id);
  else cart.set(id, next);
  renderCart();
}

function cartTotal() {
  let total = 0;
  cart.forEach((qty, id) => {
    const product = products.find((p) => p.id === id);
    total += product.price * qty;
  });
  return total;
}

function renderCart() {
  const list = $("#cartItems");
  const totalCount = [...cart.values()].reduce((a, b) => a + b, 0);

  if (cart.size === 0) {
    list.innerHTML = `<li class="cart-empty">Your bag is empty.</li>`;
  } else {
    list.innerHTML = [...cart.entries()].map(([id, qty]) => {
      const p = products.find((x) => x.id === id);
      return `
        <li>
          <div>
            <div class="cart-item__name">${p.name}</div>
            <div class="cart-item__qty">${formatPrice(p.price)} each</div>
          </div>
          <div class="cart-item__controls">
            <button class="qty-btn" data-id="${id}" data-delta="-1" aria-label="Decrease">&minus;</button>
            <span>${qty}</span>
            <button class="qty-btn" data-id="${id}" data-delta="1" aria-label="Increase">+</button>
          </div>
        </li>`;
    }).join("");
  }

  $("#cartTotal").textContent = formatPrice(cartTotal());
  $("#cartCount").textContent = totalCount;
}

function bumpCount() {
  const el = $("#cartCount");
  el.classList.add("bump");
  setTimeout(() => el.classList.remove("bump"), 300);
}

/* ---------- Validation ---------- */
const rules = {
  name: { el: "#name", test: (v) => v.trim().length >= 3, msg: "Please enter your full name." },
  phone: { el: "#phone", test: (v) => /^[+\d][\d\s-]{7,}$/.test(v.trim()), msg: "Enter a valid WhatsApp number." },
  address: { el: "#address", test: (v) => v.trim().length >= 10, msg: "Please add a delivery address." }
};

function validateForm() {
  let valid = true;
  Object.entries(rules).forEach(([key, rule]) => {
    const input = $(rule.el);
    const wrapper = input.closest(".field");
    const errorEl = $(`#${key}Error`);
    const ok = rule.test(input.value);
    wrapper.classList.toggle("invalid", !ok);
    errorEl.textContent = ok ? "" : rule.msg;
    if (!ok) valid = false;
  });
  return valid;
}

/* ---------- WhatsApp order ---------- */
function buildOrderMessage(customer) {
  const lines = [...cart.entries()].map(([id, qty]) => {
    const p = products.find((x) => x.id === id);
    return `• ${p.name} x${qty} = ${formatPrice(p.price * qty)}`;
  });

  const parts = [
    "Hello Maison Ondine, I would like to place an order:",
    "",
    ...lines,
    "",
    `*Total: ${formatPrice(cartTotal())}*`,
    "",
    `Name: ${customer.name}`,
    `WhatsApp: ${customer.phone}`,
    `Address: ${customer.address}`
  ];

  if (customer.note.trim()) parts.push(`Note: ${customer.note.trim()}`);
  return parts.join("\n");
}

function sendToWhatsApp(e) {
  e.preventDefault();

  if (cart.size === 0) {
    showToast("Please add at least one piece to your bag.");
    return;
  }
  if (!validateForm()) {
    showToast("Please fix the highlighted fields.");
    return;
  }

  const customer = {
    name: $("#name").value,
    phone: $("#phone").value,
    address: $("#address").value,
    note: $("#note").value
  };

  const message = encodeURIComponent(buildOrderMessage(customer));
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank", "noopener");
}

/* ---------- Toast ---------- */
let toastTimer;
function showToast(text) {
  const toast = $("#toast");
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

/* ---------- Scroll animations ---------- */
function observeReveal(elements, className) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add(className);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  elements.forEach((el) => io.observe(el));
}

function animateCounters() {
  const counters = $$(".stat__num");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = +el.dataset.target;
      const duration = 1400;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased);
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      io.unobserve(el);
    });
  }, { threshold: 0.5 });
  counters.forEach((c) => io.observe(c));
}

function setupNavScroll() {
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- Init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderProducts();
  renderCart();
  setupFilters();
  setupNavScroll();
  animateCounters();

  // Reveal static sections
  observeReveal($$(".reveal"), "in-view");

  // Add-to-bag buttons (event delegation)
  $("#productGrid").addEventListener("click", (e) => {
    const btn = e.target.closest(".add-btn");
    if (btn) addToCart(Number(btn.dataset.id), btn);
  });

  // Quantity controls
  $("#cartItems").addEventListener("click", (e) => {
    const btn = e.target.closest(".qty-btn");
    if (btn) changeQty(Number(btn.dataset.id), Number(btn.dataset.delta));
  });

  // Cart icon scrolls to order section
  $("#cartToggle").addEventListener("click", () => {
    document.querySelector("#contact").scrollIntoView({ behavior: "smooth" });
  });

  // Clear error styling as user types
  Object.values(rules).forEach((rule) => {
    $(rule.el).addEventListener("input", () => {
      $(rule.el).closest(".field").classList.remove("invalid");
    });
  });

  $("#orderForm").addEventListener("submit", sendToWhatsApp);
});
