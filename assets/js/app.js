
(() => {
  "use strict";

  const cfg = window.TMA_CONFIG || {};

  const demoProducts = [
    {id:"VAR001",category:"Flour",name:"Rava",tamil:"ரவை",weight:"1 Kg",rate:65,unit:"Kg",decimal:true},
    {id:"VAR002",category:"Flour",name:"Maida",tamil:"மைதா",weight:"1 Kg",rate:65,unit:"Kg",decimal:true},
    {id:"VAR003",category:"Flour",name:"Keppa Mavu",tamil:"கேப்ப மாவு",weight:"1 Kg",rate:70,unit:"Kg",decimal:true},
    {id:"VAR004",category:"Flour",name:"Rice Powder",tamil:"அரிசி மாவு",weight:"1 Kg",rate:60,unit:"Kg",decimal:true},
    {id:"VAR005",category:"Spices",name:"Jeera",tamil:"சீரகம்",weight:"1 Kg",rate:400,unit:"Kg",decimal:true},
    {id:"VAR006",category:"Spices",name:"Sombu",tamil:"சோம்பு",weight:"1 Kg",rate:280,unit:"Kg",decimal:true},
    {id:"VAR007",category:"Spices",name:"Milagu",tamil:"மிளகு",weight:"1 Kg",rate:850,unit:"Kg",decimal:true},
    {id:"VAR008",category:"Spices",name:"Kadugu",tamil:"கடுகு",weight:"1 Kg",rate:120,unit:"Kg",decimal:true},
    {id:"VAR009",category:"Spices",name:"Vendayam",tamil:"வெந்தயம்",weight:"1 Kg",rate:120,unit:"Kg",decimal:true},
    {id:"VAR010",category:"Biscult",name:"Max-Vita-Coconut",tamil:"",weight:"1 Number",rate:10,unit:"Number",decimal:false},
    {id:"VAR011",category:"Biscult",name:"Max-Vita-Chocolate",tamil:"",weight:"1 Number",rate:10,unit:"Number",decimal:false},
    {id:"VAR012",category:"Biscult",name:"Max-Vita-Cookies",tamil:"",weight:"1 Number",rate:10,unit:"Number",decimal:false},
    {id:"VAR013",category:"Juice",name:"Coco-Drink",tamil:"",weight:"80 ml",rate:10,unit:"Number",decimal:false},
    {id:"VAR014",category:"Juice",name:"Coco-Drink",tamil:"",weight:"250 ml",rate:30,unit:"Number",decimal:false}
  ];

  const money = n => new Intl.NumberFormat("en-IN", {
    style:"currency",
    currency:"INR",
    maximumFractionDigits:2
  }).format(Number(n) || 0);

  const qs = selector => document.querySelector(selector);
  const qsa = selector => [...document.querySelectorAll(selector)];

  function showNotice(message, type="info") {
    const el = qs("#notice");

    if (!el) {
      window.alert(message);
      return;
    }

    el.textContent = message;
    el.className = `notice ${type}`;
    el.hidden = false;
    el.scrollIntoView({behavior:"smooth",block:"nearest"});
  }

  function makeRequestId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }

    return "tma-" + Date.now() + "-" +
      Math.random().toString(36).slice(2);
  }

  /*
   * Submit a normal HTML form to Google Apps Script using
   * a hidden iframe. The Apps Script doPost() returns an
   * HTML page which sends the response through postMessage.
   */
  function postToAppsScript(action, payload={}) {
    return new Promise((resolve, reject) => {

      const endpoint = String(cfg.API_BASE_URL || "").trim();

      if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(endpoint)) {
        reject(new Error(
          "Please check the Google Apps Script Web App URL in config.js."
        ));
        return;
      }

      const requestId = makeRequestId();

      const frameName = "tma-frame-" +
        requestId.replace(/[^a-zA-Z0-9_-]/g, "");

      const iframe = document.createElement("iframe");

      iframe.name = frameName;
      iframe.title = "Secure form submission";
      iframe.setAttribute("aria-hidden","true");
      iframe.style.display = "none";

      const form = document.createElement("form");

      form.method = "POST";
      form.action = endpoint;
      form.target = frameName;
      form.acceptCharset = "UTF-8";
      form.style.display = "none";

      const normalized = {...payload};

      if (Object.prototype.hasOwnProperty.call(normalized,"whatsAppNumber")) {
        normalized.whatsappNumber = normalized.whatsAppNumber;
        delete normalized.whatsAppNumber;
      }

      const fields = {
        action,
        requestId,
        ...normalized
      };

      Object.entries(fields).forEach(([key,value]) => {
        if (value === undefined || value === null) return;

        const input = document.createElement("input");

        input.type = "hidden";
        input.name = key;
        input.value = String(value);

        form.appendChild(input);
      });

      let settled = false;

      const cleanup = () => {
        window.removeEventListener("message",onMessage);
        window.clearTimeout(timeoutId);
        form.remove();
        iframe.remove();
      };

      const finish = (callback,value) => {
        if (settled) return;

        settled = true;
        cleanup();
        callback(value);
      };

      const onMessage = event => {

        // Accept messages only from our own hidden iframe.
        if (event.source !== iframe.contentWindow) return;

        const data = event.data;

        if (
          !data ||
          data.type !== "TMA_API_RESPONSE" ||
          data.requestId !== requestId
        ) {
          return;
        }

        if (data.ok === true) {
          finish(resolve,data);
        } else {
          finish(
            reject,
            new Error(data.message || "The request could not be completed.")
          );
        }
      };

      const timeoutId = window.setTimeout(() => {
        finish(
          reject,
          new Error(
            "The server did not return a response. Please check your internet connection and try again. If this continues, contact the agency before submitting again."
          )
        );
      },30000);

      window.addEventListener("message",onMessage);

      document.body.appendChild(iframe);
      document.body.appendChild(form);

      try {
        form.submit();
      } catch (error) {
        finish(
          reject,
          new Error("Unable to send the request. Please try again.")
        );
      }
    });
  }

  async function api(action,payload={}) {

    if (!cfg.API_BASE_URL || cfg.API_BASE_URL.includes("PASTE_")) {
      throw new Error(
        "The Google Apps Script backend URL is missing from config.js."
      );
    }

    // Only customer registration is enabled in this development stage.
    if (cfg.DEMO_MODE === true && action !== "registerCustomer") {
      throw new Error(
        "This feature is still in demo mode and is not enabled yet."
      );
    }

    return postToAppsScript(action,payload);
  }

  function renderProducts(products=demoProducts) {

    const host = qs("#product-list");
    if (!host) return;

    const grouped = products.reduce((acc,product) => {
      (acc[product.category] ||= []).push(product);
      return acc;
    },{});

    host.innerHTML = Object.entries(grouped).map(([category,items]) => `
      <section class="category-section">
        <h2>${escapeHtml(category)}</h2>

        <div class="product-list">
          ${items.map(product => `
            <article class="product-row">

              <div class="product-info">
                <strong>${escapeHtml(product.name)}</strong>

                ${product.tamil
                  ? `<span class="tamil">${escapeHtml(product.tamil)}</span>`
                  : ""}

                <small>${escapeHtml(product.weight)}</small>
              </div>

              <div class="product-rate">
                ${money(product.rate)}
              </div>

              <label class="qty-label">
                <span>Qty</span>

                <input
                  class="qty-input"
                  type="number"
                  min="0"
                  step="${product.decimal ? "0.001" : "1"}"
                  inputmode="decimal"
                  data-id="${escapeHtml(product.id)}"
                  data-rate="${product.rate}"
                  placeholder="0"
                  aria-label="Quantity for ${escapeHtml(product.name)}"
                >
              </label>

            </article>
          `).join("")}
        </div>
      </section>
    `).join("");

    qsa(".qty-input").forEach(input => {
      input.addEventListener("input",updateCartSummary);
    });

    updateCartSummary();
  }

  function updateCartSummary() {

    const inputs = qsa(".qty-input");

    const total = inputs.reduce((sum,input) => {
      return sum +
        (Number(input.value) || 0) *
        (Number(input.dataset.rate) || 0);
    },0);

    const count = inputs.filter(input => {
      return Number(input.value) > 0;
    }).length;

    const totalEl = qs("#cart-total");
    if (totalEl) totalEl.textContent = money(total);

    const countEl = qs("#cart-count");
    if (countEl) countEl.textContent = count;

    const subtotal = qs("#subtotal-value");
    if (subtotal) subtotal.textContent = money(total);
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g,character => ({
      "&":"&amp;",
      "<":"&lt;",
      ">":"&gt;",
      '"':"&quot;",
      "'":"&#39;"
    }[character]));
  }

  function collectQuantities() {
    return qsa(".qty-input")
      .map(input => ({
        variantId:input.dataset.id,
        quantity:Number(input.value) || 0
      }))
      .filter(item => item.quantity > 0);
  }

  function validateRegistrationForm(form) {

    const email = form.elements.emailId;

    if (email && email.value.trim() && !email.checkValidity()) {
      email.focus();

      throw new Error(
        "Please enter a valid email address, or leave the field blank."
      );
    }

    const pin = form.elements.pin;

    if (pin && !/^\d{4}$/.test(pin.value)) {
      pin.focus();

      throw new Error(
        "Your PIN must contain exactly four digits."
      );
    }

    const mobile = form.elements.mobileNumber;

    if (
      mobile &&
      !/^[6-9]\d{9}$/.test(mobile.value.replace(/\D/g,""))
    ) {
      mobile.focus();

      throw new Error(
        "Please enter a valid 10-digit Indian mobile number."
      );
    }

    const whatsapp = form.elements.whatsAppNumber;

    if (
      whatsapp &&
      !/^[6-9]\d{9}$/.test(whatsapp.value.replace(/\D/g,""))
    ) {
      whatsapp.focus();

      throw new Error(
        "Please enter a valid 10-digit Indian WhatsApp number."
      );
    }
  }

  document.addEventListener("DOMContentLoaded",() => {

    // Current year in the footer.
    const year = qs("[data-current-year]");

    if (year) {
      year.textContent = new Date().getFullYear();
    }

    // Catalogue.
    if (qs("#product-list")) {
      renderProducts();
    }

    // Product search.
    const search = qs("#product-search");

    if (search) {
      search.addEventListener("input",() => {

        const term = search.value.trim().toLowerCase();

        renderProducts(
          demoProducts.filter(product =>
            [
              product.name,
              product.tamil,
              product.category
            ].join(" ").toLowerCase().includes(term)
          )
        );
      });
    }

    // Customer registration.
    const registerForm = qs("#register-form");

    if (registerForm) {
      registerForm.addEventListener("submit",async event => {

        event.preventDefault();

        const submitButton =
          registerForm.querySelector('[type="submit"]');

        try {

          validateRegistrationForm(registerForm);

          if (submitButton) {
            submitButton.disabled = true;
            submitButton.dataset.originalText =
              submitButton.textContent;
            submitButton.textContent = "Submitting...";
          }

          const payload = Object.fromEntries(
            new FormData(registerForm).entries()
          );

          const result = await api("registerCustomer",payload);

          showNotice(
            result.message ||
            "Registration submitted. The agency will review and approve your account.",
            "success"
          );

          registerForm.reset();

        } catch (error) {

          showNotice(
            error.message ||
            "Registration could not be submitted. Please try again.",
            "error"
          );

        } finally {

          if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent =
              submitButton.dataset.originalText ||
              "Submit Registration";
          }
        }
      });
    }

    // Customer login.
    const loginForm = qs("#login-form");

    if (loginForm) {
      loginForm.addEventListener("submit",async event => {

        event.preventDefault();

        const payload = Object.fromEntries(
          new FormData(loginForm).entries()
        );

        try {

          const result = await api("customerLogin",payload);

          if (!result.sessionToken) {
            throw new Error(
              "The login service did not return a session. Please contact the agency."
            );
          }

          sessionStorage.setItem(
            "tmaCustomerSession",
            result.sessionToken
          );

          location.href = "catalogue.html";

        } catch (error) {

          showNotice(error.message,"error");
        }
      });
    }

    // Checkout placeholder.
    const checkoutForm = qs("#checkout-form");

    if (checkoutForm) {
      checkoutForm.addEventListener("submit",event => {

        event.preventDefault();

        const items = collectQuantities();

        if (!items.length) {
          showNotice(
            "Please enter a quantity for at least one product.",
            "error"
          );
          return;
        }

        showNotice(
          "Checkout and Razorpay will be enabled in a later development stage.",
          "info"
        );
      });
    }

    // Coupon placeholder.
    const couponButton = qs("#apply-coupon");

    if (couponButton) {
      couponButton.addEventListener("click",() => {
        showNotice(
          "Coupon validation will be connected to the owner-managed Coupons sheet.",
          "info"
        );
      });
    }

    // Rate form placeholder.
    const rateForm = qs("#rate-form");

    if (rateForm) {
      rateForm.addEventListener("submit",event => {

        event.preventDefault();

        showNotice(
          "Rate saving and rate-history tracking will be enabled in a later development stage.",
          "info"
        );
      });
    }

  });

})();
