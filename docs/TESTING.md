# Testing & QA Checklist

## Automated Unit Tests (`npm test`)
- `tests/format.test.js` — PKR fare formatting, seat labels, route direction, status helpers, date/time formatting, initials, and class-name joining.
- `tests/whatsapp.test.js` — Pakistani/international number normalization, validation, `wa.me` link generation, and passenger/driver/safety messages.
- `tests/stats.test.js` — CO₂ savings estimation and completed trip earnings/spend aggregation.

## Manual QA Checklist
- [ ] User registration and login (email/password and Google OAuth)
- [ ] Posting a ride with interactive Leaflet pickup/drop-off pins
- [ ] Filtering rides by city, university, direction, and date
- [ ] Requesting a seat, driver accept/reject flow, and seat count updates
- [ ] WhatsApp contact button stays masked until booking status is `accepted`
- [ ] Realtime chat drawer messaging between driver and passenger