(() => {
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

  const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n)||0);
  const qs = s => document.querySelector(s);
  const qsa = s => [...document.querySelectorAll(s)];

  function showNotice(message, type="info") {
    const el = qs("#notice");
    if (!el) { alert(message); return; }
    el.textContent = message;
    el.className = `notice ${type}`;
    el.hidden = false;
  }

  async function api(action, payload={}) {
    if (!cfg.API_BASE_URL || cfg.API_BASE_URL.includes("PASTE_")) {
      throw new Error("The Google Apps Script backend has not been connected yet. This page is currently a frontend starter.");
    }
    const response = await fetch(cfg.API_BASE_URL, {
      method:"POST",
      headers:{"Content-Type":"text/plain;charset=utf-8"},
      body:JSON.stringify({action,...payload})
    });
    if (!response.ok) throw new Error(`Server error (${response.status})`);
    const data = await response.json();
    if (!data.success) throw new Error(data.message || "The request could not be completed.");
    return data;
  }

  function renderProducts(products=demoProducts) {
    const host = qs("#product-list");
    if (!host) return;
    const grouped = products.reduce((acc,p)=>(acc[p.category] ||= []).push(p),{});
    host.innerHTML = Object.entries(grouped).map(([category,items]) => `
      <section class="category-section">
        <h2>${escapeHtml(category)}</h2>
        <div class="product-list">
          ${items.map(p=>`
            <article class="product-row">
              <div class="product-info">
                <strong>${escapeHtml(p.name)}</strong>
                ${p.tamil ? `<span class="tamil">${escapeHtml(p.tamil)}</span>` : ""}
                <small>${escapeHtml(p.weight)}</small>
              </div>
              <div class="product-rate">${money(p.rate)}</div>
              <label class="qty-label">
                <span>Qty</span>
                <input class="qty-input" type="number" min="0" step="${p.decimal ? "0.001":"1"}" inputmode="decimal" data-id="${p.id}" data-rate="${p.rate}" placeholder="0" aria-label="Quantity for ${escapeHtml(p.name)}">
              </label>
            </article>`).join("")}
        </div>
      </section>`).join("");
    qsa(".qty-input").forEach(input=>input.addEventListener("input", updateCartSummary));
    updateCartSummary();
  }

  function updateCartSummary() {
    const total = qsa(".qty-input").reduce((sum,input)=>sum + (Number(input.value)||0)*(Number(input.dataset.rate)||0),0);
    const count = qsa(".qty-input").filter(i=>Number(i.value)>0).length;
    const totalEl = qs("#cart-total");
    if (totalEl) totalEl.textContent = money(total);
    const countEl = qs("#cart-count");
    if (countEl) countEl.textContent = count;
    const subtotal = qs("#subtotal-value");
    if (subtotal) subtotal.textContent = money(total);
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  function collectQuantities() {
    return qsa(".qty-input").map(input=>({variantId:input.dataset.id,quantity:Number(input.value)||0}))
      .filter(x=>x.quantity>0);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const year = qs("[data-current-year]");
    if (year) year.textContent = new Date().getFullYear();

    if (qs("#product-list")) renderProducts();

    const search = qs("#product-search");
    if (search) search.addEventListener("input", () => {
      const term = search.value.trim().toLowerCase();
      renderProducts(demoProducts.filter(p => [p.name,p.tamil,p.category].join(" ").toLowerCase().includes(term)));
    });

    const registerForm = qs("#register-form");
    if (registerForm) registerForm.addEventListener("submit", async e => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(registerForm).entries());
      try {
        await api("registerCustomer",payload);
        showNotice("Registration submitted. The agency will review and approve your account.","success");
        registerForm.reset();
      } catch(err) { showNotice(err.message); }
    });

    const loginForm = qs("#login-form");
    if (loginForm) loginForm.addEventListener("submit", async e => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(loginForm).entries());
      try {
        const result = await api("customerLogin",payload);
        sessionStorage.setItem("tmaCustomerSession",result.sessionToken || "");
        location.href = "catalogue.html";
      } catch(err) { showNotice(err.message); }
    });

    const checkoutForm = qs("#checkout-form");
    if (checkoutForm) checkoutForm.addEventListener("submit", async e => {
      e.preventDefault();
      const items = collectQuantities();
      if (!items.length) { showNotice("Please enter a quantity for at least one product.","error"); return; }
      showNotice("The checkout and Razorpay connection will be enabled after the Apps Script backend is deployed.","info");
    });

    const couponBtn = qs("#apply-coupon");
    if (couponBtn) couponBtn.addEventListener("click",()=>showNotice("Coupon validation will be connected to the owner-managed Coupons sheet."));

    const rateForm = qs("#rate-form");
    if (rateForm) rateForm.addEventListener("submit",e=>{
      e.preventDefault();
      showNotice("Rate saving and rate-history tracking will be enabled after backend connection.");
    });
  });
})();
