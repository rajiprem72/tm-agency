# Thiruchendur Murugan Agency – GitHub Pages Frontend

This is the initial mobile-first frontend starter for the wholesale ordering portal.

## Files
- `index.html` – home page
- `customer-register.html` – shopkeeper registration
- `customer-login.html` – shopkeeper login
- `catalogue.html` – category-wise catalogue preview with quantity inputs
- `checkout.html` – checkout placeholder
- `order-history.html` – order history placeholder
- `admin/` – owner dashboard pages
- `assets/css/style.css` – shared responsive styling
- `assets/js/config.js` – public frontend settings
- `assets/js/app.js` – frontend behaviour

## Publish on GitHub Pages
1. Create a GitHub repository, for example `thiruchendur-murugan-agency`.
2. Upload the complete contents of this folder (not the ZIP itself).
3. In repository Settings → Pages, select the branch and root folder.
4. Save and wait for GitHub Pages to publish.

## Important: backend is not connected yet
This package is a frontend starter, not a live ordering/payment application.
The product catalogue currently shows the 14 sample products for preview.
Forms show a backend-not-connected message until the Google Apps Script Web App is built and deployed.

When the backend is ready:
1. Deploy the Apps Script project as a Web App.
2. Set access appropriately for the intended public customer workflow.
3. Copy the Web App URL into `assets/js/config.js` as `API_BASE_URL`.
4. Set `DEMO_MODE` to `false` after API integration and testing.

The Apps Script backend must validate every request, authenticate customers/admins, verify Razorpay payments server-side, allocate invoice numbers safely, and send email/WhatsApp notifications. Do not put Razorpay secret keys, Gupshup API keys, or admin credentials in this GitHub repository.

## Business details
M/S Thiruchendur Murugan Agency  
90D, Sudukattanpatti Village, Rameshwaram – 623526  
Phone: 9894535526  
Email: thiruchendurmuruganagency@gmail.com  
GSTIN: 33FPWPS6290L2ZQ

GST rates, HSN codes and tax calculation must be confirmed with the agency's accountant before issuing live tax invoices.
