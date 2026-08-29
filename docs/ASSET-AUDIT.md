# Asset and claim audit

## Deployable hackathon prototype

The running application uses the exact model files, rendered thumbnails, Draco assets, hotspot coordinates, loader, material treatment, lighting, camera, controls, transitions, and scene environment from [`thebuggeddev/anatomy`](https://github.com/thebuggeddev/anatomy) commit `8c0e6f321a47f895ae58ce098028b92774733ee9`.

The repository has no public license file. The project owner supplied explicit direct permission for this hackathon use on 2026-08-29. That private permission is the basis for use; this audit does not describe the files as open source. Reconfirm the scope of permission before any broader commercial release or redistribution.

Imported specimens: brain, eye, heart, intestine, kidneys, liver, lungs, pancreas, and skin. The files are served from `public/models`, `public/anatomy`, and `public/draco`. The copied renderer source lives in `lib/anatomy/three`; only local type imports were adapted to fit this application.

All nine GLB files now have local SHA-256 values in the quest provenance manifest. These hashes attest to the files used by this repository; they do not expand the scope of the owner permission.

## Medical and scientific framing

- Removed illustrative medical percentages and outcome claims from the active product.
- The 3D specimens are educational reference models, not diagnostic or clinical tools.
- The child experience excludes diagnosis, treatment, and clinical-condition content.
- `content/manifests/lost-brain-signal.provenance.json` is the immutable prototype source record.
- An educator and subject-matter reviewer must approve the content before a child study.
