# n8n-nodes-etudelocale

This is an n8n community node. It lets you use the [Étude Locale API](https://etudelocale.fr/en/isochrone-api/) in your n8n workflows.

Étude Locale turns French public data into figures about a place: who lives within ten minutes, which shops trade nearby, which ones opened or closed, what a business sells for. It covers mainland France.

[Installation](#installation) · [Operations](#operations) · [Credentials](#credentials) · [Example workflows](#example-workflows) · [Compatibility](#compatibility) · [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) of the n8n community nodes documentation and enter `n8n-nodes-etudelocale`.

The first npm release is on its way. Until then, clone this repository and run `npm install`, then `npm run dev`: n8n starts on your computer with the node loaded.

## Operations

| Resource | Operation | What you get |
|---|---|---|
| Area | Get Isochrone | The areas reached on foot, by bike, by public transport or by car in a given time, with their residents |
| Area | Get Population of a Polygon | The residents of an area that you drew |
| Area | Compare Addresses | The areas of two to eight addresses, each resident counted once |
| Shop | Find Around an Address | The shops of one or more trades, with name, address and distance |
| Shop | Get Openings and Closures | The shops opened and closed around an address since a date |
| Trade | Get Sale Prices | The median price of businesses sold, in a department and in France |
| Trade | Get Benchmarks | Density, survival, median revenue and net income |
| Trade | Get Many | The 139 trades and their IDs, free of charge |

With **Simplify** on, each area or shop is one n8n item, ready for a spreadsheet or a database. Turn it off to receive the full GeoJSON answer, with its totals, dates and sources.

The names of the fields and of the trades are in French, as in the API: `habitants` is the number of residents, `nom` the name, `adresse` the address, `distance_m` the distance in metres.

## Credentials

1. Create an account at [etudelocale.fr](https://etudelocale.fr/carte-isochrone/api/compte/) with your email address. No credit card is needed.
2. Create a key. It starts with `el_` and is shown once.
3. In n8n, create an **Étude Locale API** credential and paste the key.

An account includes 100 basic areas every month and 2 € of credit. After that, usage is prepaid: 0.01 € per basic area, 0.05 € per area for each paid option, 0.10 € per 20 shops listed, 0.20 € per 20 openings and closures listed, 1.50 € per call for sale prices or benchmarks. A refused call is never charged. [Current prices](https://etudelocale.fr/carte-isochrone/api/#tarifs).

## Example workflows

**Enrich a list of addresses.** Google Sheets (get rows) → Étude Locale (Area, Get Isochrone, with the address column as *Address*) → Google Sheets (update row) with `habitants`.

**Watch a neighbourhood every month.** Schedule Trigger (monthly) → Étude Locale (Shop, Get Openings and Closures, with *Since* set to `{{ $now.minus({ months: 2 }) }}`) → Slack or email. New registrations reach the official directory a few weeks late, which is why the period is longer than a month.

**Prepare a visit.** Form Trigger (address and trade) → Étude Locale (Shop, Find Around an Address) → Étude Locale (Trade, Get Sale Prices) → email.

## Compatibility

Built with version 1 of the n8n nodes API and tested on n8n 2.50.16.

## Resources

* [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
* [Étude Locale API documentation](https://etudelocale.fr/carte-isochrone/api/) (in French)
* [Overview of the API in English](https://etudelocale.fr/en/isochrone-api/)

Data: Insee, IGN, OpenStreetMap contributors, BODACC and INPI, under the licences and attributions given in each answer. Contact: contact@etudelocale.fr

## License

[MIT](LICENSE.md)
