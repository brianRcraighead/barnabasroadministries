# Pathway / Barnabas feature comparison

Compared source and deployment workflows November 29, 2026. This is a code/behavior comparison, not a search-ranking or public-site-content assessment.

## Added to Barnabas from Pathway

- Preserve complete image proportions for photos, newsletters, profiles and galleries. New/replacement photos default to full image; deliberate cropping remains available. Media thumbnails also show complete images. Freeform phone stacking uses the natural image height.
- Drag item handles and keyboard reordering within sections. Whole item objects move, retaining copy, image metadata, styles and links.
- Stable reordering: keep the preview scroll and focus, atomically replace changed sections, atomically replace only the selected block controls, retain expanded item editors, and avoid unchanged resize/highlight writes.
- Visible Add partner below the preview list, focus the new name, and collapse title-only rows whose heading was removed. Restore/Undo preserves their original text.
- Source-derived page metadata, social sharing previews and homepage Organization microdata. Retain canonical URLs/sitemaps and permit indexing only on the configured public domain; studio/lab remain noindex. Do not invent address, phone, social accounts or organization claims.

Barnabas's four ministry themes, outline content, blank starter blocks, logo, dashboard links, saved-revision publishing guard and separate account/credentials remain its own. All 27 section-library IDs already exist in both editors: Pathway's extra wording is organization-specific template content, not extra block capabilities.

## Worth adding to Pathway (recommendations only)

1. **Preview a theme on real current pages before applying it.** Barnabas offers Desktop/Phone theme previews with an explicit Apply action. Reuse that interaction with Pathway's flyer palette; importing the ministry visual themes is optional.
2. **A smaller CI storage/resource footprint.** Barnabas disables Actions caches/artifact uploads, cancels superseded Check runs, and bounds the Check job to ten minutes. Pathway still caches npm/Astro data and does not bound/cancel Check runs in the same way. Preserve its existing 15-minute publication timeout and publication concurrency controls.
3. **Frozen-snapshot deployment guard.** Barnabas checks both target account/Worker and page hashes before uploading, and refuses generic production builds without an editor publication job. Pathway already publishes on demand; adapting this safeguard adds protection against accidental local/alternate deployment commands.
4. **Atomic block-controls updates.** Barnabas now builds replacement controls off-document, restores outer scroll, and keeps expanded item editors open after a reorder. It also tracks the item object across rapid repeated arrow keys so a held key cannot move the wrong neighboring item before redraw. Pathway still empties/rebuilds that panel directly, which can clamp scroll on short pages.
5. **Convenient service links.** Barnabas places Cloudflare and GitHub shortcuts in the editor sidebar. Pathway could add its own account/repository links; administrator-only placement would keep Tanja's UI focused.

## Already shared

Contextual formatting and custom saved themes; safe internal/external link editing; page deletion with Undo and incoming-link warnings; freeform canvas and content sections; photo uploads/cropping; section library, duplication and cross-page movement; password changes and server-enforced roles; per-user browser draft recovery; Undo/Redo, saved revisions and explicit Save/Publish. Both public websites remain static Astro with no visitor JavaScript.

No Pathway code, project data, credentials, DNS or deployment is changed by this Barnabas parity update. Its code is read only for comparison.
