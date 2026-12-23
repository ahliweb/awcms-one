---
bump: patch
type: fix
impact: public
---

# A reload during a short network fault no longer hides the room a shopper holds

The reservation page remembers the room that this browser tab holds, so a reload shows the countdown and the payment button again. When the server could not be asked at that moment, the page forgot the room and showed the booking form. A second booking was then refused, because the shopper held the last room already, or it held a second room.

- The page now says that it could not check the room, keeps it, and offers "Coba lagi" and a link to the shopper's reservations. A blocked account gets the store's WhatsApp link instead of "Coba lagi".
- While booking is switched off, the page says that booking is not available. The tab still remembers the room.
- After a session that ended, the page asks for a sign-in and shows the room again afterwards.
