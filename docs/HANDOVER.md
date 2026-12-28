# What a real client supplies

1. Company name, logo, phone number and the towns covered.
2. Registration, licence and insurance details. In Connecticut the registration number goes in all advertising.
3. Their own price list for the calculator (`src/domain/estimate.js`).
4. Real before and after photos, with the homeowner's permission.
5. Real reviews, copied from where they were posted, with links.
6. Warranty and insurance pages checked by their lawyer for their state.
7. A texting and calling service (paid by the client) and a small server for bookings. The board already has the stages and the words.
8. The lender they work with, and the wording their lender requires, for the monthly payment sum on the cost page.
9. Their own repair prices for the repairs page and the report (`src/domain/report.js`).
10. The consent line under the booking form, checked by their lawyer. In the US, keep the time and wording of each consent, and stop texting when someone replies STOP.

Before launch: remove `noindex` in `src/layout/head.html`, the concept labels, and set `IS_DEMO` to `false`.
