# Assets

Static assets for the CIF portal, organised by type:

- `logos/` — CIF / IIT Guwahati logos and emblems
- `images/` — photographs (facility, events, instruments)
- `icons/` — custom icon files (non-lucide)
- `placeholders/` — fallback / placeholder graphics
- `illustrations/` — decorative illustrations and vector art

Import via the `@` alias, e.g. `import logo from '@/assets/logos/cif-logo.svg'`.

The UI currently uses lucide-react icons and a deterministic gradient
`ImagePlaceholder` component, so these folders are ready for real CIF media
to be dropped in during Phase 2 without restructuring.
