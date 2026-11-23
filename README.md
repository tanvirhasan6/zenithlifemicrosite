# Zenith Life product purchase prototype

A focused, page-by-page policy-shopping flow inspired by the staged application pattern in the reference images. It has no website header, footer, or support link.

## Seven pages

1. Coverage type
2. Product and premium option
3. Customer KYC
4. Nominee
5. Review
6. Payment method
7. Demo completion

## Products

Life and Health each show four products. The supplied premiums and benefits are displayed for the Monthly Saving Plan, Level Premium Monthly Saving Plan, Zenith Assurance Plan, and Zenith Peace Plan. Micro-Term Life + Accident, Probashi Parivar Bima, Hospital Cash Cover, and Women’s Maternity Takaful are marked proposed because final benefit and eligibility details are not available.

## Run locally

```sh
npm ci
npm run dev
```

## Source layout

`src/App.jsx` coordinates the page flow and shared form state. Individual screens live in `src/pages/`; reusable controls live in `src/components/`; product and flow lists live in `src/data/catalog.js`; validation, storage, and document helpers live in `src/utils/purchase.js`.

## Run in Docker

From `/home/pc-05/projects`:

```sh
docker compose up --build zenithlife-microsite
```

Open <http://localhost:4174>. Stop with `docker compose stop zenithlife-microsite`.

## Demo behavior

The temporary startup page lets you choose Upay, bKash, Nagad, Rocket, or Direct. Partner choices restrict payment to that party; Direct shows every payment option. Remove the temporary startup page by setting `SHOW_PARTNER_LAUNCHER` to `false` in `src/App.jsx` after partner entry links are configured.

Choosing a coverage type opens its product page directly. KYC validates Bangladesh mobile numbers, email format, and ID number formats. It collects parent names, gender, ID type, front/back document images, applicant photo, and signature. Nominee details include ID type, number, and document images. The date picker is custom and mobile-friendly.

Life-plan premium variants appear as separate selectable plan cards. Image files larger than 500 KB are resized/compressed in the browser to 500 KB or less before they are held for the demo. Applicant and nominee photos are required. Only image files are accepted; source file size has no fixed cap, but the browser must be able to decode the image.

Product choices and non-file form text are stored in localStorage with a 30-day expiry; successful demo payment clears the draft. This prototype stores form text, including identity numbers, in browser storage and must only use dummy data. Uploaded images stay in page memory and must be selected again after reload. A successful demo payment generates a clearly labeled sample policy number and downloadable PDF. No real payment, policy issuance, or SMS/email happens. Production needs secure upload/storage, server-side validation, payment-provider callbacks, KYC, policy issuance, and notifications.
