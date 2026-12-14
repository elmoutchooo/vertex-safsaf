# Panorama artwork repairs — 6 October 2026

The visual audit covered all 137 active bundled panoramas: 130 Targa Island
interiors and 7 Miraya exterior scenes. It identified 36 images with visible
longitude-wrap discontinuities. The other 101 had no additional severe defect
confirmed in the audit.

36 replacements were selected as visual improvements. The final two scenes —
Appartement Type 1's terrace and Miraya's playground — were completed in a
follow-up edit. Their wrap seams were recentered for targeted imagegen repair,
then returned to the original yaw. They are stored under `public/panoramas/repaired-v2/`.
Both were reviewed in perspective projections facing the original join and the
opposite direction. The previous sharp sky/facade seam is no longer visible in
those inspected views. Some terrace textures/arch support details and playground
foliage changed during reconstruction. No unresolved item from the original
36-image wrap audit remains in `remaining.json`; this does not certify that all
source geometry is physically accurate or that every minor texture transition
is absent. Existing limitations below still apply.

`manifest.json` records the approved replacement for each original URL, its
dimensions, encoded-file checksum, and the imagegen edit prompt. The new images
are versioned under `public/panoramas/repaired-v1/`. Original source images are
retained byte-for-byte under `assets/historical-media/panorama-before-v1/` in Git.
The old public image paths also serve the approved artwork, eliminating bulky
outdated copies from the deployment while preserving direct links.
`lib/media-variants.json` resolves existing tour URLs to versioned replacements,
preserving scene associations and custom-upload behavior.

The repairs use the built-in image generation editor to complete objects at the
image edges and reconstruct continuous wall, floor, glazing, or landscape joins.
The editor's output is converted to WEBP at quality 95 without further visual
retouching. Approved images were inspected both flat and in a seam-centered
perspective projection. Numerical edge error was used only as a diagnostic,
because low error can still conceal clipped or duplicated objects.

These remain illustrative reconstructed views, not architectural surveys. Room
identity and the arrangement of major fixtures were preserved; some edge objects
and nearby surfaces shifted to complete the missing join. Small lighting or
texture transitions can remain, particularly in foliage. No claim of pixel-exact
preservation or new physical-phone/browser testing is made by this asset audit.
The Duplex Type 3 dining room retains a visible floor/perspective transition;
the Duplex Type 4 dining room retains a minor foliage transition. Both selected
edits complete major fixtures that were previously cut at the wrap boundary.

Admin room thumbnails and the hotspot editor now use the same image resolution
mapping as the public tour viewer, so a saved scene previews the same artwork.
