const CART_KEY = "mynee-cart-v1";
const FREE_SHIPPING = 1999;
const SHIPPING_RATE = 99;
const PRODUCT = {
  id: "mynee-joint-nutri-blend",
  title: "Joint Nutri-Blend",
  prices: {
    "one-time": 1999,
    subscribe: 1699
  },
  labels: {
    "one-time": "One-time purchase",
    subscribe: "Subscribe & save"
  }
};

const state = {
  qty: 1,
  purchaseType: "one-time",
  cart: []
};

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
}).format(Number(value));

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    state.cart = Array.isArray(saved)
      ? saved.filter((item) => item && PRODUCT.prices[item.purchaseType] && Number(item.qty) > 0)
      : [];
  } catch {
    state.cart = [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  } catch {
    /* Cart still works for this session if storage is unavailable. */
  }
}

function cartCount() {
  return state.cart.reduce((total, item) => total + Number(item.qty), 0);
}

function cartSubtotal() {
  return state.cart.reduce((total, item) => total + item.qty * PRODUCT.prices[item.purchaseType], 0);
}

function shippingCost() {
  const subtotal = cartSubtotal();
  if (!subtotal) return 0;
  return subtotal >= FREE_SHIPPING ? 0 : SHIPPING_RATE;
}

function syncBodyLock() {
  const cartPage = $("#cartPage");
  const paymentPage = $("#paymentPage");
  const hasOpenLayer =
    Boolean(cartPage && !cartPage.hidden) ||
    Boolean(paymentPage && !paymentPage.hidden) ||
    Boolean($(".mobile-menu.is-open"));
  document.body.classList.toggle("is-locked", hasOpenLayer);
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

function updateCartCount() {
  const count = cartCount();
  const countEl = $("#cartCount");
  const drawerCount = $("#cartDrawerCount");
  const plural = $("#cartDrawerPlural");
  if (countEl) countEl.textContent = count;
  if (drawerCount) drawerCount.textContent = count;
  if (plural) plural.textContent = count === 1 ? "" : "s";
}

function updateShipping() {
  const subtotal = cartSubtotal();
  const remaining = Math.max(0, FREE_SHIPPING - subtotal);
  const message = $("#shippingMessage");
  const progress = $("#shippingProgress");
  if (!message || !progress) return;

  if (!subtotal) {
    message.textContent = `Free shipping on orders over ${money(FREE_SHIPPING)}.`;
    progress.style.width = "0%";
    return;
  }

  if (remaining === 0) {
    message.textContent = "You've unlocked free shipping.";
    progress.style.width = "100%";
  } else {
    message.textContent = `You're ${money(remaining)} away from free shipping.`;
    progress.style.width = `${Math.min(100, (subtotal / FREE_SHIPPING) * 100)}%`;
  }
}

function cartItemTemplate(item) {
  const optionLabel = PRODUCT.labels[item.purchaseType];
  const linePrice = item.qty * PRODUCT.prices[item.purchaseType];

  return `
    <article class="cart-item" data-type="${item.purchaseType}">
      <div class="cart-item__image">
        <img src="assets/mynee-jar.svg" alt="" width="440" height="780">
      </div>
      <div class="cart-item__body">
        <div class="cart-item__top">
          <h3 class="cart-item__title">${PRODUCT.title}</h3>
          <button class="cart-item__remove" type="button" data-remove="${item.purchaseType}">Remove</button>
        </div>
        <p class="cart-item__option">${optionLabel} · 250g · 30 servings</p>
        <div class="cart-item__bottom">
          <span class="cart-item__price">${money(linePrice)}</span>
          <div class="cart-item__qty" aria-label="Quantity for ${optionLabel}">
            <button type="button" data-cart-qty="-1" data-type="${item.purchaseType}" aria-label="Decrease quantity">
              <svg class="icon" aria-hidden="true"><use href="#i-minus"/></svg>
            </button>
            <span>${item.qty}</span>
            <button type="button" data-cart-qty="1" data-type="${item.purchaseType}" aria-label="Increase quantity">
              <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderCart() {
  const itemsWrap = $("#cartItems");
  const empty = $("#cartEmpty");
  const foot = $("#cartFoot");
  if (!itemsWrap || !empty || !foot) return;

  $$(".cart-item", itemsWrap).forEach((item) => item.remove());

  if (!state.cart.length) {
    empty.hidden = false;
    foot.hidden = true;
  } else {
    empty.hidden = true;
    foot.hidden = false;
    state.cart.forEach((item) => {
      itemsWrap.insertAdjacentHTML("beforeend", cartItemTemplate(item));
    });
  }

  const subtotalEl = $("#cartSubtotal");
  if (subtotalEl) subtotalEl.textContent = money(cartSubtotal());

  updateCartCount();
  updateShipping();
}

function setPurchaseType(type) {
  if (!PRODUCT.prices[type]) return;
  state.purchaseType = type;

  $$(".purchase-option").forEach((option) => {
    const input = $("input", option);
    option.classList.toggle("is-selected", Boolean(input && input.checked));
  });

  const unitPrice = PRODUCT.prices[type];
  const priceEl = $("#shopPrice");
  const buttonPrice = $("#addToBagPrice");
  const buttonLabel = $("#addToBagLabel");

  if (priceEl) priceEl.textContent = money(unitPrice);
  if (buttonPrice) buttonPrice.textContent = money(unitPrice * state.qty);
  if (buttonLabel) buttonLabel.textContent = type === "subscribe" ? "Add subscription" : "Add to bag";
}

function updateShopPricing() {
  const unitPrice = PRODUCT.prices[state.purchaseType];
  const qtyEl = $("#shopQty");
  const priceEl = $("#shopPrice");
  const buttonPrice = $("#addToBagPrice");
  if (qtyEl) qtyEl.textContent = state.qty;
  if (priceEl) priceEl.textContent = money(unitPrice);
  if (buttonPrice) buttonPrice.textContent = money(unitPrice * state.qty);
}

function addToBag() {
  const type = state.purchaseType;
  const existing = state.cart.find((item) => item.purchaseType === type);

  if (existing) {
    existing.qty += state.qty;
  } else {
    state.cart.push({
      id: PRODUCT.id,
      purchaseType: type,
      qty: state.qty
    });
  }

  saveCart();
  renderCart();
  openCart();
  showToast(`${state.qty} ${state.qty === 1 ? "jar" : "jars"} added to your bag.`);
}

function changeCartQty(type, delta) {
  const item = state.cart.find((entry) => entry.purchaseType === type);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter((entry) => entry.purchaseType !== type);
  }

  saveCart();
  renderCart();
}

function removeCartItem(type) {
  state.cart = state.cart.filter((entry) => entry.purchaseType !== type);
  saveCart();
  renderCart();
  showToast("Removed from your bag.");
}

function openCart() {
  const page = $("#cartPage");
  if (!page) return;

  page.hidden = false;
  page.setAttribute("aria-hidden", "false");
  page.scrollTop = 0;
  syncBodyLock();
  window.setTimeout(() => $("#closeCart")?.focus(), 80);
}

function closeCart() {
  const page = $("#cartPage");
  if (!page) return;

  page.hidden = true;
  page.setAttribute("aria-hidden", "true");
  syncBodyLock();
}

function renderCheckoutSummary() {
  const wrap = $("#checkoutItems");
  if (!wrap) return;

  wrap.innerHTML = state.cart
    .map(
      (item) => `
        <div class="checkout-summary__item">
          <img src="assets/mynee-jar.svg" alt="" width="440" height="780">
          <div>
            <strong>${PRODUCT.title} × ${item.qty}</strong>
            <span>${PRODUCT.labels[item.purchaseType]}</span>
          </div>
          <em>${money(item.qty * PRODUCT.prices[item.purchaseType])}</em>
        </div>
      `
    )
    .join("");

  const subtotal = cartSubtotal();
  const shipping = shippingCost();
  const total = subtotal + shipping;

  $("#checkoutSubtotal").textContent = money(subtotal);
  $("#checkoutShipping").textContent = shipping ? money(shipping) : "Free";
  $("#checkoutTotalSummary").textContent = money(total);
  $("#checkoutTotal").textContent = money(total);
}

function openCheckout() {
  if (!state.cart.length) {
    showToast("Add a jar to your cart first.");
    return;
  }

  const page = $("#paymentPage");
  if (!page) return;

  closeCart();
  $("#toast")?.classList.remove("is-visible");
  renderCheckoutSummary();

  const form = $("#checkoutForm");
  const success = $("#checkoutSuccess");
  const content = $("#paymentContent");
  form?.reset();
  if (success) success.hidden = true;
  if (content) content.hidden = false;

  page.hidden = false;
  page.setAttribute("aria-hidden", "false");
  page.scrollTop = 0;
  syncBodyLock();
  window.setTimeout(() => $("input[name='firstName']")?.focus(), 80);
}

function closeCheckout() {
  const page = $("#paymentPage");
  if (!page) return;

  page.hidden = true;
  page.setAttribute("aria-hidden", "true");
  syncBodyLock();

  const success = $("#checkoutSuccess");
  const content = $("#paymentContent");
  if (success) success.hidden = true;
  if (content) content.hidden = false;
}

function backToCart() {
  closeCheckout();
  openCart();
}

function openMenu() {
  const menu = $("#mobileMenu");
  const button = $("#openMenu");
  if (!menu) return;
  menu.classList.add("is-open");
  menu.setAttribute("aria-hidden", "false");
  button?.setAttribute("aria-expanded", "true");
  syncBodyLock();
  window.setTimeout(() => $("#closeMenu")?.focus(), 80);
}

function closeMenu() {
  const menu = $("#mobileMenu");
  const button = $("#openMenu");
  if (!menu) return;
  menu.classList.remove("is-open");
  menu.setAttribute("aria-hidden", "true");
  button?.setAttribute("aria-expanded", "false");
  syncBodyLock();
}

function trapFocus(event) {
  if (event.key !== "Tab") return;

  let activeLayer = $(".mobile-menu.is-open");
  const cartPage = $("#cartPage");
  const paymentPage = $("#paymentPage");

  if (!activeLayer && paymentPage && !paymentPage.hidden) activeLayer = paymentPage;
  if (!activeLayer && cartPage && !cartPage.hidden) activeLayer = cartPage;
  if (!activeLayer) return;

  const focusable = $$(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
    activeLayer
  ).filter((el) => el.offsetParent !== null && !el.closest("[hidden]"));

  if (!focusable.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

const ingredients = {
  almonds: {
    name: "Almonds",
    tag: "Vitamin E + magnesium",
    text: "A gentle crunch with magnesium for normal muscle function and vitamin E to help protect cells from oxidative stress."
  },
  walnuts: {
    name: "Walnuts",
    tag: "Plant omega-3 ALA",
    text: "One of the few nuts rich in ALA, a plant-based omega-3 that supports heart health as part of a balanced diet."
  },
  raisins: {
    name: "Black raisins",
    tag: "Naturally sweet polyphenols",
    text: "Sun-dried and naturally sweet, black raisins bring polyphenols to the blend—the reason Mynee needs no added sugar."
  },
  apricots: {
    name: "Dried apricots",
    tag: "Potassium + fibre",
    text: "Chewy, bright and a source of potassium and fibre for everyday digestive wellbeing."
  },
  figs: {
    name: "Mission figs",
    tag: "Calcium + fibre",
    text: "Soft mission figs bring natural sweetness, a little calcium and a generous dose of fibre to the mix."
  },
  pumpkin: {
    name: "Pumpkin seeds",
    tag: "Zinc + magnesium",
    text: "A savoury note and a source of zinc and magnesium for normal immune and muscle function."
  }
};

function initIngredientExplorer() {
  const rows = $$(".ingredient-row");
  if (!rows.length) return;

  rows.forEach((row) => {
    row.addEventListener("click", () => {
      const key = row.dataset.ingredient;
      const data = ingredients[key];
      if (!data) return;

      rows.forEach((item) => {
        const isActive = item === row;
        item.classList.toggle("is-active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });

      const name = $("#ingredientName");
      const text = $("#ingredientText");
      const tag = $("#ingredientTag");
      if (name) name.textContent = data.name;
      if (text) text.textContent = data.text;
      if (tag) tag.textContent = data.tag;
    });
  });
}

function initEvents() {
  $("#openCart")?.addEventListener("click", openCart);
  $("#closeCart")?.addEventListener("click", closeCart);
  $("#checkoutBtn")?.addEventListener("click", openCheckout);
  $("#closeCheckout")?.addEventListener("click", closeCheckout);
  $("#successClose")?.addEventListener("click", closeCheckout);
  $("#openMenu")?.addEventListener("click", openMenu);
  $("#closeMenu")?.addEventListener("click", closeMenu);

  $$("[data-close-cart]").forEach((button) => {
    button.addEventListener("click", closeCart);
  });

  $$("[data-close-checkout]").forEach((button) => {
    button.addEventListener("click", closeCheckout);
  });

  $$("[data-back-cart]").forEach((button) => {
    button.addEventListener("click", backToCart);
  });

  $$(".mobile-menu a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  $("#emptyShop")?.addEventListener("click", () => {
    closeCart();
    $("#shop")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("#qtyMinus")?.addEventListener("click", () => {
    state.qty = Math.max(1, state.qty - 1);
    updateShopPricing();
  });

  $("#qtyPlus")?.addEventListener("click", () => {
    state.qty = Math.min(20, state.qty + 1);
    updateShopPricing();
  });

  $$('input[name="purchaseType"]').forEach((input) => {
    input.addEventListener("change", () => setPurchaseType(input.value));
  });

  $("#addToBag")?.addEventListener("click", addToBag);

  $("#cartItems")?.addEventListener("click", (event) => {
    const qtyButton = event.target.closest("[data-cart-qty]");
    if (qtyButton) {
      changeCartQty(qtyButton.dataset.type, Number(qtyButton.dataset.cartQty));
      return;
    }

    const removeButton = event.target.closest("[data-remove]");
    if (removeButton) {
      removeCartItem(removeButton.dataset.remove);
    }
  });

  $("#checkoutForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    state.cart = [];
    saveCart();
    renderCart();

    const content = $("#paymentContent");
    const success = $("#checkoutSuccess");
    if (content) content.hidden = true;
    if (success) success.hidden = false;
    success?.querySelector("button")?.focus();
  });

  const newsletterForm = $("#newsletterForm");
  const newsletterEmail = $("#newsletterEmail");
  const newsletterMessage = $("#newsletterMessage");
  const newsletterField = newsletterEmail?.closest(".newsletter__field");

  const clearNewsletterState = () => {
    if (newsletterMessage) {
      newsletterMessage.textContent = "";
      newsletterMessage.classList.remove("is-error", "is-success");
    }
    newsletterField?.classList.remove("is-invalid", "is-success");
    newsletterEmail?.removeAttribute("aria-invalid");
  };

  newsletterEmail?.addEventListener("input", clearNewsletterState);

  newsletterForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    clearNewsletterState();

    const email = newsletterEmail?.value.trim() || "";
    if (newsletterEmail && newsletterEmail.value !== email) newsletterEmail.value = email;

    if (!newsletterEmail || !email || !newsletterEmail.checkValidity()) {
      if (newsletterMessage) {
        newsletterMessage.textContent = "Enter a valid email address.";
        newsletterMessage.classList.add("is-error");
      }
      newsletterField?.classList.add("is-invalid");
      newsletterEmail?.setAttribute("aria-invalid", "true");
      newsletterEmail?.focus();
      return;
    }

    if (newsletterMessage) {
      newsletterMessage.textContent = "You're on the list. Welcome to the kitchen.";
      newsletterMessage.classList.add("is-success");
    }
    newsletterField?.classList.add("is-success");
    newsletterForm.reset();
  });

  const reviewCarousel = $("[data-review-carousel]");
  if (reviewCarousel) {
    const track = $(".review-track", reviewCarousel);
    const prev = $("[data-carousel-prev]", reviewCarousel);
    const next = $("[data-carousel-next]", reviewCarousel);
    const dots = $("[data-carousel-dots]", reviewCarousel);

    if (track && prev && next && dots) {
      const positions = () => {
        const max = Math.max(0, track.scrollWidth - track.clientWidth);
        const trackRect = track.getBoundingClientRect();
        const starts = $$(".review-card", track).map((card) => {
          const left = card.getBoundingClientRect().left - trackRect.left + track.scrollLeft;
          return Math.round(Math.min(Math.max(left, 0), max));
        });
        return starts.filter((value, index) => starts.indexOf(value) === index);
      };
      const lastIndex = () => Math.max(0, positions().length - 1);
      const currentIndex = () => {
        const list = positions();
        return list.reduce((best, position, index) => {
          const distance = Math.abs(position - track.scrollLeft);
          const bestDistance = Math.abs(list[best] - track.scrollLeft);
          return distance < bestDistance ? index : best;
        }, 0);
      };
      let dotCount = -1;

      const update = () => {
        const index = currentIndex();
        const last = lastIndex();
        Array.from(dots.children).forEach((dot, i) => {
          const active = i === index;
          dot.classList.toggle("is-active", active);
          if (active) dot.setAttribute("aria-current", "true");
          else dot.removeAttribute("aria-current");
        });
        prev.disabled = index === 0;
        next.disabled = index === last;
      };

      const goTo = (index) => {
        const list = positions();
        const target = Math.max(0, Math.min(index, list.length - 1));
        const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
        track.scrollTo({ left: list[target] || 0, behavior });
        update();
      };

      const buildDots = () => {
        const count = lastIndex() + 1;
        if (count === dotCount) return;
        dotCount = count;
        dots.replaceChildren();
        for (let i = 0; i < count; i += 1) {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "reviews__dot";
          dot.setAttribute("aria-label", `Go to review ${i + 1} of ${count}`);
          dot.addEventListener("click", () => goTo(i));
          dots.append(dot);
        }
        update();
      };

      prev.addEventListener("click", () => goTo(currentIndex() - 1));
      next.addEventListener("click", () => goTo(currentIndex() + 1));
      track.addEventListener("scroll", update, { passive: true });
      track.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          goTo(currentIndex() + 1);
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          goTo(currentIndex() - 1);
        }
      });
      window.addEventListener("resize", () => {
        buildDots();
        update();
      });
      buildDots();
    }
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const cartPage = $("#cartPage");
      const paymentPage = $("#paymentPage");
      const success = $("#checkoutSuccess");

      if (paymentPage && !paymentPage.hidden) {
        if (success && !success.hidden) closeCheckout();
        else backToCart();
      } else if (cartPage && !cartPage.hidden) {
        closeCart();
      } else if ($(".mobile-menu.is-open")) {
        closeMenu();
      }
    }

    trapFocus(event);
  });

  window.addEventListener("scroll", () => {
    $("#siteHeader")?.classList.toggle("is-scrolled", window.scrollY > 12);
  }, { passive: true });
}

function init() {
  loadCart();
  initEvents();
  initIngredientExplorer();
  setPurchaseType("one-time");
  updateShopPricing();
  renderCart();

  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();
}

init();
