# Photos

Drop real photos here. They are picked up automatically by name, converted to AVIF and WebP at build
time, sized for each slot and lazy-loaded. Nothing breaks while a file is missing: the slot is hidden.

| File name (jpg, jpeg, png or webp) | Where it appears | Minimum size |
|---|---|---|
| `henk-botha.jpg` | About page portrait, Person schema image | 800 × 1000 px (portrait) |
| `office.jpg` | Contact page and Randhart page (office exterior or reception) | 1600 × 1000 px (landscape) |

Rules:
- Only use photos the practice owns or has a licence for. No stock photos of strangers posing as staff.
- A photo is never shown larger than its real size, so small files simply render smaller.
- Describe each photo in `src/lib/photos.ts` (the `alt` text) if what it shows differs from the default.
