// Add the shop's WhatsApp number (country code + digits only) and UPI ID here.
// Example format: whatsappNumber: "919876543210", upiId: "shopname@bank"
const CAKE_SHOP_CONFIG = {
  whatsappNumber: "",
  upiId: "",
  currency: "INR",
  locale: "en-IN"
};

function startCakeShop() {
  const config = CAKE_SHOP_CONFIG;
  const catalog = new Map(window.cakes.map(cake => [String(cake.id), cake]));
  const sizes = ["500 g", "1 kg", "1.5 kg"];
  const storageKey = "cake-homemade.cart.v1";
  const currency = new Intl.NumberFormat(config.locale, {
    style: "currency", currency: config.currency, maximumFractionDigits: 0
  });
  const money = amount => currency.format(amount);
  const escapeText = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const cost = item => catalog.get(item.id).price * (item.size + 1) * item.quantity;
  const total = () => cart.reduce((sum, item) => sum + cost(item), 0);
  const count = () => cart.reduce((sum, item) => sum + item.quantity, 0);
  const validQuantity = value => Number.isInteger(value) && value >= 1 && value <= 99;

  // Restore choices only. Prices and availability always come from the current menu.
  let cart = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      cart = saved.filter(item => item && catalog.has(item.id) &&
        Number.isInteger(item.size) && sizes[item.size] && validQuantity(item.quantity) &&
        typeof item.inscription === "string" && item.inscription.length <= 36);
    }
  } catch { /* Local file previews and private browsing can block storage. */ }

  function updateCart() {
    const amount = count();
    document.querySelectorAll("[data-count]").forEach(node => node.textContent = amount);
    document.querySelectorAll("[data-cart]").forEach(node => {
      node.setAttribute("aria-label", `Open cart, ${amount} ${amount === 1 ? "item" : "items"}`);
    });
    try { localStorage.setItem(storageKey, JSON.stringify(cart)); } catch { /* Keep in memory. */ }
  }

  const drawer = document.createElement("dialog");
  drawer.className = "ch-drawer";
  drawer.setAttribute("aria-labelledby", "ch-title");
  drawer.innerHTML = `
    <form class="ch-panel">
      <header class="ch-top">
        <button class="ch-back" type="button" data-ch="cart" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>Cart
        </button>
        <h2 id="ch-title" tabindex="-1" autofocus></h2>
        <button class="ch-close" type="button" data-ch="close" aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M5 19 19 5"/></svg>
        </button>
      </header>
      <div class="ch-content"></div>
      <div class="ch-actions"></div>
    </form>`;
  document.body.append(drawer);
  const form = drawer.querySelector("form");
  const body = drawer.querySelector(".ch-content");
  const actions = drawer.querySelector(".ch-actions");
  const title = drawer.querySelector("#ch-title");
  let page, selection, editIndex;
  const drafts = { checkout: {}, custom: {} };

  function rememberForm() {
    if (page === "checkout" || page === "custom") {
      drafts[page] = Object.fromEntries(new FormData(form));
    }
  }

  function show(nextPage, heading, content, footer, back = false) {
    rememberForm();
    page = nextPage;
    title.textContent = heading;
    drawer.querySelector(".ch-back").hidden = !back;
    body.innerHTML = content;
    actions.innerHTML = footer;
    body.scrollTop = 0;
    if (!drawer.open) drawer.showModal();
    title.focus({ preventScroll: true });
  }

  const picture = (cake, className) =>
    `<img class="${className}" src="${escapeText(cake.image)}" alt="${escapeText(cake.alt || cake.name)}">`;
  const quantityControl = (quantity, name) => `
    <div class="ch-stepper">
      <button type="button" data-ch="less" aria-label="Decrease ${escapeText(name)} quantity" ${quantity <= 1 ? "disabled" : ""}>−</button>
      <span aria-live="polite">${quantity}</span>
      <button type="button" data-ch="more" aria-label="Increase ${escapeText(name)} quantity" ${quantity >= 99 ? "disabled" : ""}>+</button>
    </div>`;

  function product(id, index = -1) {
    const cake = catalog.get(id);
    if (!cake) return;
    editIndex = index;
    selection = index < 0 ? { id, size: 0, quantity: 1, inscription: "" } : { ...cart[index] };
    show("product", index < 0 ? "Cake details" : "Edit cake", `
      ${picture(cake, "ch-photo")}
      <h3>${escapeText(cake.name)}</h3>
      <p class="ch-caption">${escapeText(cake.description)}</p>
      <fieldset class="ch-sizes">
        <legend>Choose a size</legend>
        ${sizes.map((size, i) => `
          <label>
            <input type="radio" name="size" value="${i}" ${i === selection.size ? "checked" : ""}>
            <span>${size}<small>${money(cake.price * (i + 1))}</small></span>
          </label>`).join("")}
      </fieldset>
      <label class="ch-field">
        <span>Message on cake <small>Optional</small></span>
        <input type="text" name="inscription" placeholder="Happy birthday, Priya!" maxlength="36" value="${escapeText(selection.inscription)}">
      </label>`, `
      <div class="ch-buy">
        ${quantityControl(selection.quantity, cake.name)}
        <button type="submit" class="ch-primary">
          ${index < 0 ? "Add to cart" : "Update cart"}
          <span class="ch-price" aria-live="polite">${money(cost(selection))}</span>
        </button>
      </div>`, index >= 0);
  }

  function saveSelection() {
    selection.inscription = form.elements.inscription.value.trim();
    if (editIndex >= 0) cart.splice(editIndex, 1);
    const match = cart.find(item => item.id === selection.id &&
      item.size === selection.size && item.inscription === selection.inscription &&
      validQuantity(item.quantity + selection.quantity));
    if (match) match.quantity += selection.quantity;
    else if (editIndex >= 0) cart.splice(editIndex, 0, selection);
    else cart.push(selection);
    updateCart();
    showCart();
  }

  function itemRow(item, index, editable) {
    const cake = catalog.get(item.id);
    return `
      <div class="ch-item" data-row="${index}">
        ${picture(cake, "ch-thumb")}
        <div class="ch-info">
          <div class="ch-item-top">
            <strong>${escapeText(cake.name)}</strong>
            <span class="ch-price">${money(cost(item))}</span>
          </div>
          <p class="ch-caption">${sizes[item.size]}${editable ? "" : ` × ${item.quantity}`}</p>
          ${item.inscription ? `<p class="ch-note">“${escapeText(item.inscription)}”</p>` : ""}
          ${editable ? `
            <div class="ch-edit">
              ${quantityControl(item.quantity, cake.name)}
              <button type="button" class="ch-link" data-ch="edit" aria-label="Edit ${escapeText(cake.name)}">Edit</button>
              <button type="button" class="ch-link" data-ch="remove" aria-label="Remove ${escapeText(cake.name)}">Remove</button>
            </div>` : ""}
        </div>
      </div>`;
  }

  const subtotal = () => `<div class="ch-subtotal">Subtotal <strong aria-live="polite">${money(total())}</strong></div>`;
  function showCart() {
    if (!cart.length) {
      show("cart", "Your cart", `
        <div class="ch-empty">
          ${picture(window.cakes[0], "ch-empty-photo")}
          <h3>Your cart is empty</h3>
          <p class="ch-caption">Choose a cake and add a message of your own.</p>
        </div>`, '<a class="ch-primary" href="#shop" data-ch="close">Shop cakes</a>');
      return;
    }
    show("cart", "Your cart", `
      ${cart.map((item, index) => itemRow(item, index, true)).join("")}
      <a class="ch-link ch-shop" href="#shop" data-ch="close">Continue shopping</a>`, `
      ${subtotal()}
      <button class="ch-primary" type="submit">Checkout <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>`);
  }

  function changeQuantity(button, row, delta) {
    const item = row ? cart[Number(row.dataset.row)] : selection;
    if (!validQuantity(item.quantity + delta)) return;
    item.quantity += delta;
    const stepper = button.closest(".ch-stepper");
    stepper.querySelector("span").textContent = item.quantity;
    stepper.querySelector('[data-ch="less"]').disabled = item.quantity === 1;
    stepper.querySelector('[data-ch="more"]').disabled = item.quantity === 99;
    (row || actions).querySelector(".ch-price").textContent = money(cost(item));
    if (row) {
      updateCart();
      actions.querySelector(".ch-subtotal strong").textContent = money(total());
    }
  }


  function customerFields(custom) {
    const draft = drafts[custom ? "custom" : "checkout"];
    const today = new Date();
    const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return `
      <label class="ch-field">Your name
        <input name="customer" autocomplete="name" required maxlength="80" pattern=".*\\S.*" value="${escapeText(draft.customer || "")}">
      </label>
      <div class="ch-fields">
        <label class="ch-field">Pickup date
          <input type="date" name="pickup" required min="${localDate}" value="${escapeText(draft.pickup || "")}">
        </label>
        ${custom ? `
          <label class="ch-field">Guests
            <input type="number" min="1" name="guests" inputmode="numeric" required value="${escapeText(draft.guests || "")}">
          </label>` : `
          <label class="ch-field"><span>Phone <small>Optional</small></span>
            <input type="tel" autocomplete="tel" name="phone" maxlength="24" value="${escapeText(draft.phone || "")}">
          </label>`}
      </div>
      <label class="ch-field">
        ${custom ? "Tell us about your cake" : "<span>Order notes <small>Optional</small></span>"}
        <textarea name="notes" maxlength="500" rows="${custom ? 3 : 2}" ${custom ? "required" : ""}
          placeholder="${custom ? "Occasion, flavour, colours and design ideas" : "Pickup time or special requests"}">${escapeText(draft.notes || "")}</textarea>
      </label>`;
  }

  const chatNote = () => config.whatsappNumber.trim()
    ? "Review and send your message in WhatsApp. We’ll confirm availability and pricing there."
    : "Choose the bakery’s chat in WhatsApp to send your request.";
  const submitChat = label => `
    <button type="submit" class="ch-primary">${label}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>
    </button>`;

  function checkout() {
    if (!cart.length) return showCart();
    show("checkout", "Checkout", `
      <div class="ch-review">
        ${cart.map((item, index) => itemRow(item, index, false)).join("")}
      </div>
      ${customerFields(false)}
      <label class="ch-check">
        <input type="checkbox" name="payRequest" ${drafts.checkout.payRequest ? "checked" : ""}>
        <span>Ask for a WhatsApp Pay or UPI payment request</span>
      </label>
      <p class="ch-caption">${chatNote()}</p>
      ${config.upiId.trim() ? `
        <p class="ch-direct">
          Once the bakery confirms your total, you can
          <button type="button" class="ch-link" data-ch="upi">pay ${money(total())} by UPI</button>
          to ${escapeText(config.upiId)}.
        </p>` : ""}`, `
      ${subtotal()}
      ${submitChat("Continue on WhatsApp")}`, true);
  }

  function customOrder() {
    show("custom", "Custom cake", `
      <img class="ch-photo ch-custom" src="assets/custom.webp" alt="A baker piping buttercream on a pink cake">
      <p class="ch-caption">Tell us what you have in mind. You can share reference photos in WhatsApp.</p>
      ${customerFields(true)}
      <p class="ch-caption">${chatNote()}</p>`, submitChat("Get a quote on WhatsApp"));
  }

  function orderMessage() {
    const data = drafts[page];
    const date = new Date(data.pickup + "T12:00:00").toLocaleDateString(config.locale,
      { day: "numeric", month: "long", year: "numeric" });
    const lines = [`Hi Cake Homemade! I’m ${data.customer.trim()}.`];
    if (page === "custom") {
      lines.push(`I'd like a custom cake for ${data.guests} guests.`);
    } else {
      lines.push("I’d like to order:", ...cart.map(item => {
        const label = `${item.quantity} × ${catalog.get(item.id).name} (${sizes[item.size]}) — ${money(cost(item))}`;
        return item.inscription ? `${label}\n   Cake message: “${item.inscription}”` : label;
      }), `\nSubtotal: ${money(total())}`);
    }
    lines.push(`Pickup: ${date}`);
    if (data.phone?.trim()) lines.push(`Phone: ${data.phone.trim()}`);
    if (data.notes.trim()) lines.push(data.notes.trim());
    lines.push("\nPlease confirm availability and the final price.");
    if (data.payRequest) lines.push("Please send a WhatsApp Pay or UPI payment request once confirmed.");
    return lines.join("\n");
  }

  function whatsapp(text) {
    const number = config.whatsappNumber.replace(/\D/g, "");
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (page === "product") return saveSelection();
    if (page === "cart") return checkout();
    rememberForm();
    whatsapp(orderMessage());
  });

  form.addEventListener("change", event => {
    if (event.target.name !== "size") return;
    selection.size = Number(event.target.value);
    actions.querySelector(".ch-price").textContent = money(cost(selection));
  });

  drawer.addEventListener("close", rememberForm);
  drawer.addEventListener("click", event => {
    if (event.target === drawer) return drawer.close();
    const button = event.target.closest("[data-ch]");
    if (!button) return;
    const row = button.closest("[data-row]");
    const index = row ? Number(row.dataset.row) : -1;
    switch (button.dataset.ch) {
      case "close": drawer.close(); break;
      case "cart": showCart(); break;
      case "less": changeQuantity(button, row, -1); break;
      case "more": changeQuantity(button, row, 1); break;
      case "edit": product(cart[index].id, index); break;
      case "remove": {
        const scroll = body.scrollTop;
        cart.splice(index, 1);
        updateCart();
        showCart();
        body.scrollTop = scroll;
        break;
      }
      case "upi": {
        if (!config.upiId.trim() || !cart.length) return;
        const params = new URLSearchParams({
          pa: config.upiId.trim(), pn: "Cake Homemade", am: total().toFixed(2),
          cu: config.currency, tn: "Cake Homemade order"
        });
        window.location.href = "upi://pay?" + params.toString().replaceAll("+", "%20");
        break;
      }
    }
  });

  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-product],[data-cart],[data-custom-order],[data-whatsapp]");
    if (!trigger || drawer.contains(trigger)) return;
    event.preventDefault();
    if (trigger.hasAttribute("data-cart")) showCart();
    else if (trigger.hasAttribute("data-custom-order")) customOrder();
    else if (trigger.hasAttribute("data-whatsapp")) whatsapp("Hi Cake Homemade! I have a question about a cake.");
    else product(trigger.dataset.product);
  });

  updateCart();
}

if (document.readyState === "loading" || !window.cakes) {
  document.addEventListener("DOMContentLoaded", startCakeShop, { once: true });
} else startCakeShop();

