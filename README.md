# Zurely Workspace — concept demo

A clickable Next.js build of the **Zurely Workspace — Concept Demo** design: an agent's workspace for
rental leads, listings and owners. All data is fictional mock data held in memory; there is no backend.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 (it redirects to My Leads). The layout switches from phone to laptop at 860px wide.

| Script              | What it does                         |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Dev server with hot reload           |
| `npm run build`     | Production build                     |
| `npm start`         | Serve the production build           |
| `npm test`          | Matching-rule tests (Node test runner) |
| `npm run lint`      | ESLint                               |
| `npm run typecheck` | TypeScript, no emit                  |

## Demo script

1. **Leads › Aisyah Rahman**: her enquiry, then 3 matches. Shortlist units and "Send to Aisyah".
2. **View listing › Kinrara Residence**: Rent & availability › Edit › Save (matches re-check).
3. Select Aisyah › **Start Tenancy Agreement** › Continue.
4. **Lead link**: Leads › Request details via WhatsApp › Preview form › Send › Back to workspace.
5. **Reverse match**: Listings › Add listing › Confirm address › Save — potential leads appear.

Use **Reset demo** between agents. Reloading the page also resets everything.

## Routes

| Path                                         | Screen                                   |
| -------------------------------------------- | ---------------------------------------- |
| `/leads`                                     | My Leads                                 |
| `/leads/new`                                 | Add lead                                 |
| `/leads/[leadId]`                            | Lead details & matches                   |
| `/leads/[leadId]/edit`                       | Edit requirements                        |
| `/leads/request-details`                     | Request details via WhatsApp             |
| `/leads/request-details/form`                | Lead link form (what the lead sees)      |
| `/leads/request-details/submitted`           | Lead link thank-you                      |
| `/listings`                                  | My Listings                              |
| `/listings/new`                              | Add listing                              |
| `/listings/[listingId]`                      | Listing details & potential leads        |
| `/listings/[listingId]/tenancy/[leadId]`     | Start tenancy agreement                  |
| `/listings/[listingId]/tenancy/[leadId]/started` | End of demo                          |
| `/owners`, `/owners/[ownerId]`               | Owners and their linked listings         |

## Code map

- `src/app/` — routes; each `page.tsx` renders one screen from `src/components/screens/`.
- `src/components/app-shell.tsx` — phone header and tab bar, laptop header, toast, back link.
- `src/lib/mock-data.ts` — the sample owners, listings and leads. Replace with API calls later.
- `src/lib/matching.ts` — the matching rules (area or nearby area, budget up to 6% over, bedrooms,
  pets, parking, move-in up to a month late; at most two caveats). Covered by `matching.test.ts`.
- `src/lib/workspace-store.tsx` — in-memory state and actions (add/edit listings and leads, shortlists).
- `src/lib/navigation.tsx` — the in-app trail behind "‹ Aisyah"-style back links, plus one-shot toasts.

WhatsApp, calls, the map pin and the tenancy agreement itself are simulated.
