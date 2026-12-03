## API and developer guide

MobileLibraries provides a public, read-only REST API and vector tile service so developers, councils, and civic tech projects can build on UK mobile library data.

- Interactive **[Swagger API documentation](https://api.mobilelibraries.org/api-docs/)**
- Base API URL: `https://api.mobilelibraries.org/api`
- Vector tiles: `https://tiles.mobilelibraries.org/{z}/{x}/{y}.mvt`

### Data model

Data is structured around five core resources following the [mobile library stops schema](https://schema.librarydata.uk/mobile-library-stops):

- **Local authorities (`/localauthorities`)** — library services operating mobile libraries, including name, GSS code, website, and timetable links.
- **Mobiles (`/mobiles`)** — individual mobile library vehicles, linked to their operating authority.
- **Routes (`/routes`)** — named recurring routes with iCalendar `RRULE` schedules (`frequency`).
- **Stops (`/stops`)** — scheduled stopping points with coordinates, addresses, arrival/departure times, and upcoming visit dates (`route_schedule`).
- **Trips (`/trips`)** — road journey legs between consecutive stops (`origin_stop_id` to `destination_stop_id`), including distance and estimated duration.

### Common endpoints

- `GET /api/localauthorities` — list all participating library services.
- `GET /api/mobiles` and `GET /api/mobiles/locations` — list vehicles and their current or estimated live stop progress.
- `GET /api/routes` — list routes, optionally filtered by `local_authority_id` or `mobile_id`.
- `GET /api/stops?page=1&limit=10` — query stops with optional `longitude`, `latitude`, `distance` (metres), `local_authority_id`, `mobile_id`, or `route_id` filters.
- `GET /api/stops/{id}/ics` — download an iCalendar (`.ics`) reminder file for a stop.
- `GET /api/stops/{id}/pdf` — download a printable PDF timetable sheet for a stop.

### Vector tiles

Map clients such as MapLibre GL can consume `https://tiles.mobilelibraries.org/{z}/{x}/{y}.mvt` directly. The tileset exposes two layers:

- **`stops`** — point features with `id`, `name`, and `route_schedule`.
- **`trips`** — line features with `id`, `origin_stop_id`, `destination_stop_id`, `origin_stop_name`, and `destination_stop_name`.

### Usage & licensing

No API key is required for read-only requests. Please cache responses sensibly where possible and credit the underlying council open data sources (typically published under the [Open Government Licence v3](http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)). See our [Data page](/data) for full source and licensing details.

If you are building something with the API or spot an issue, please [send us an email](mailto:info@librarieshacked.org).
