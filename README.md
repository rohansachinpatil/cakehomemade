# Cake Homemade

A mobile-first cake shop with a searchable menu, a saved cart, cake inscriptions and WhatsApp checkout. The storefront is static HTML, CSS and JavaScript with local images and fonts.

## Deploy to Vercel

Open [Vercel](https://vercel.com/new) and select `rohansachinpatil/cakehomemade` in **Add New → Project**. Keep the root directory at the repository root. The included `vercel.json` serves `public/` without a build step. No packages or environment variables are needed.

## Run locally

Open `public/index.html` directly or run `python -m http.server 5087 --directory public` from the repository root and visit http://localhost:5087.

## Configure the shop

- Edit `CAKE_SHOP_CONFIG` in `public/script.js`. Enter the public shop WhatsApp number with country code and digits only. With no number, customers select a recipient in WhatsApp.
- The checkout checkbox requests payment details in the order message. Setting a merchant UPI ID enables a separate link to open a UPI app. The shop confirms orders and verifies payments manually. This site has no payment verification backend.
- Update sample items and 500 g prices in `public/storefront.js`. The first three items correspond to the featured photos in `public/index.html`. For 1 kg and 1.5 kg cakes the demo charges twice and three times the base price respectively.
- Review the generated cake images, pickup guidance and FAQ before accepting orders. The cart uses browser storage. Customer contact details stay in page memory until checkout opens WhatsApp.

Fraunces and DM Sans are bundled with their licences under `public/assets/`.

## Live Demo

[Open the live application](https://cakehomemade.vercel.app)
