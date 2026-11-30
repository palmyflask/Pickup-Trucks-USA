# Database — Pickup Trucks USA

The truck data lives in `js/data.js` as two JavaScript arrays. `data/manufacturers.json` and `data/trucks.json` are faithful mirrors of those arrays (same fields, same values), generated for future use. The live page loads `js/data.js` — it does not load the JSON files.

## BRANDS (11 objects)

Fields per brand:

| Field | Meaning | Example |
|---|---|---|
| `name` | Brand name | `"Ford"` |
| `tag` | Short label | `"American · Est. 1903"` |
| `meta` | Headquarters / plant info | `"Dearborn, Michigan — Ford Motor Company"` |
| `models` | Model list, one string | `"Maverick · Ranger · F-150 · F-150 Lightning · Super Duty"` |
| `note` | One-sentence description | `"The F-Series has been America's best-selling truck line for nearly five decades."` |

Brands: Ford, Chevrolet, GMC, Ram, Toyota, Nissan, Honda, Hyundai, Jeep, Rivian, Tesla.

## TRUCKS (26 objects)

Fields per truck:

| Field | Meaning | Example |
|---|---|---|
| `name` | Truck name | `"Ford F-150"` |
| `brand` | Must match a `BRANDS` name | `"Ford"` |
| `cls` | Size class | `"Compact"`, `"Midsize"`, `"Full-size"`, `"Heavy Duty"`, `"Electric"` |
| `fuel` | Short powertrain string | `"Gas / Hybrid / Diesel*"` |
| `tow` | Max towing, lbs (integer) | `13500` |
| `payload` | Max payload, lbs (integer) | `2445` |
| `img` | Optional photo path | `"images/image-11.jpg"` |
| `alt` | Optional photo alt text (only when `img` exists) | `"Gray Ford F-150 pickup truck parked in a grassy field"` |
| `note` | Optional badge (only the Nissan Titan has one) | `"Final model year: 2024"` |
| `best` | 1–2 sentence "known for" description | `"The best-selling vehicle in America..."` |

Only 10 of the 26 trucks have an `img`. Trucks without one render a gradient placeholder card.

## What is NOT in the data

Per truck there is currently no: model year, trim, cab configuration, bed length, engine detail (beyond the `fuel` string), horsepower, torque, transmission, drivetrain, MSRP, exterior colors, interior options, factory wheels/tires, more than one photo, or source references.

## Spec-verification policy

**Do not invent specifications.** The `tow` and `payload` values are the highest factory ratings for recent model years — maximums, not per-configuration verified specs. They change with cab, bed, engine, and axle. The site says this on the page (lineup intro and footer) and tells visitors to confirm the exact configuration with the manufacturer.

Rules:

- Never present a towing/payload figure as a verified per-trim spec.
- Never add horsepower, torque, MSRP, trim, cab, bed, or color values unless they come from a verified manufacturer source. Leave the field blank or mark it unverified instead.
- Do not mix unverified values with verified factory data. If a value is added, record its source with it.
- The Nissan Titan ended production after the 2024 model year and is listed for reference only.
