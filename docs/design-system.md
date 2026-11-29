# Notebook design system

## Paper, ink and surfaces

Use Source Serif 4 and warm paper for the notebook. Reserve colour for actions, research lenses and reading provenance. Theme selection changes the semantic tokens on the root element.

| Role | Light | Dark | Use |
| --- | --- | --- | --- |
| Paper / ink | #F7F5F0 / #292725 | #24211F / #F3EEE7 | Page, body, inverted controls |
| Warm gray | #756B63 | #B5AA9F | Secondary palette. Use the tested muted text role (#70665E in light mode) for labels |
| Coral | #FF5A4F | #FF5A4F | Selected edges and active rules. Use accent (#B83A31 in light mode) for text |
| Teal | #426F6A | #8FC0B8 | Generalization and concept relationships |
| Ochre | #AD804C | #D9AE7A | Geometry and editorial rules. Light geometry text uses #85592A |

L0 (`--surface-l0`) is the page. L1 (`--surface-l1`) is the section field, #EFEBE3 / #2C2826. L2 (`--surface-l2`) is the content surface for inset material such as code, callouts and overview readings, #F1EDE5 / #2B2724. Ordinary prose sits directly on the page. Selection has its own fill, #F7E4DC / #372824.

## Text contrast

Computed from the CSS sRGB values. Normalize each channel to 0–1, linearize it using the 0.04045 breakpoint, then compute luminance with weights 0.2126, 0.7152 and 0.0722. Divide the lighter luminance plus 0.05 by the darker plus 0.05. Each cell gives the lowest ratio across L0, L1, L2 and the selection fill. The threshold for body text and labels is 4.5:1.

| Text role | Light minimum | Dark minimum |
| --- | ---: | ---: |
| Ink | 12.11:1 | 12.20:1 |
| Secondary ink | 7.70:1 | 9.69:1 |
| Muted and unavailable | 4.55:1 | 6.18:1 |
| Action | 4.63:1 | 4.58:1 |
| Author’s notes | 4.63:1 | 6.17:1 |
| Author-curated · AI-assisted | 4.57:1 | 7.37:1 |
| AI overview | 5.08:1 | 6.97:1 |
| Research lens labels (all five) | 4.60:1 | 6.17:1 |
| Reading text tints (all five) | 4.57:1 | 6.17:1 |

Paper on ink measures 13.66:1 light and 13.86:1 dark. Action text on the accent fill measures 5.23:1 and 5.20:1 respectively. The selected graph edge uses dark paper text on raw coral (5.20:1 in either theme). Faint ink is for strokes. To de-emphasize a graph item, mute its text and fade its mark independently.

## Type, spacing and rules

Serif type carries headings, paper titles and prose. The body is 1.0625rem with 1.6 line height. Use IBM Plex Mono for short labels, years and counts. The micro, caption and label steps are 0.66, 0.68 and 0.72rem. Small, compact and base text use 0.9, 0.95 and 1rem. Section titles use 1.4rem and page titles scale from 2.4 to 4rem. Keep reader size and measure user-adjustable.

The spacing scale uses quarter-rem units. Steps 1, 2 and 3 separate marks, labels and controls. Steps 4, 5 and 6 separate related blocks. Steps 8, 12 and 16 separate sections. Preserve fluid gutters and type-relative spacing inside prose.

Use a 1px hairline for divisions, a 2px rule for focus or active navigation and a 3px rule for provenance or lens markers. Controls use a 2px radius, chips use the pill radius, and dots use the round radius.

## Motif budget

| Location | Geometry |
| --- | --- |
| Home hero | One citation arc per outgoing reference of the featured paper beside the eyebrow. Arc endpoints encode publication years |
| Hub questions | One citation fragment in each question’s letter gutter. Up to four distinct neighbours of its lead paper come from recorded incoming and outgoing citations. Horizontal position encodes publication year. |
| Hub lenses and reading path | One ruled axis beside each group title |
| Papers and Notes | Existing section and entry rules only |
| Paper and concept readings | Keep prose, equations, figures and controls clear of decorative geometry |

The inline SVGs occupy dedicated layout boxes, clip at their edges and inherit ink at 22% opacity on Home and 16% on Hub. They ignore pointer input, stay hidden from assistive technology and disappear in print. The Home citation figure and interactive graph remain labelled content.

## Reading provenance and states

Keep the full reading-kind label visible where provenance is introduced. Pair “Author’s notes” with coral, “Author-curated · AI-assisted” with ochre, “AI overview” with teal, and “Reading unavailable” with muted ink. State source coverage, scientific review and publication status separately.

| State | Treatment |
| --- | --- |
| Hover | Strengthen the link underline or control border. Filled actions use accent and on-accent text. |
| Keyboard focus | Show a 2px accent outline with a 3px offset. |
| Active | Mark the current navigation destination with a strong coral rule. |
| Selected | Use a fill and border or inverse text. Expose the pressed or selected state on the control. |
| Disabled | Use the native disabled state when an action is unavailable. Keep its label legible and omit interaction feedback. |
| Pending | Expose loading status. Use a static placeholder for readings and legible TeX while equations are pending. |
| Error | Identify what failed in text. Use the accent for formula errors and preserve the source expression. |
| Empty | Explain the missing reading or zero results in text and keep available navigation or filters accessible. |

Short colour and border transitions use 180ms. The one-shot reading target highlight uses 1600ms. Reduced motion disables animation, transitions and smooth scrolling. All decorative SVGs are static.

## Responsive layout

Keep the main wrapper fluid with a 1240px maximum, extended to 1440px for the reader. At 1180px the reader outline gives way to dock controls. At 1080px the Hub question body stacks and the dense graph switches to its list presentation. At 900px the Home hero, Hub and reader use one main column. At 760px navigation can scroll and Notes filters stack. Let labels and controls wrap, keep motifs within their own gutters and allow wide tables to scroll within the reading measure.
