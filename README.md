# GrokTech / Parallax

A continuous spatial experience for an independent, hands-on technologist. The primary offer is sovereign AI: customer-owned compute installed on-premises or hosted in a professional data center, fixed-price setup and user training, and optional monthly support and security maintenance. The page connects that offer to a whole-system perspective, broader IT services, public contributions and a direct invitation. GrokTech is the public identity. No personal aliases, employment chronology or life story.

## Design

Parallax shows how a change of perspective makes relationships visible. The opening presents three apertures obliquely, as separate depths, each with a third of the frame and a fragment of the signal. At Perception they square up, the frame completes and the signal becomes one unbroken line. Real project windows are framed the same way, with offset layers that slide into one. The frame returns warm beside the invitation.

When the planes align at Perception, the grok definition (1961 Heinlein, 2021 GrokTech) resolves under the copy and stays. Without the canvas, with paused motion or with reduced motion, it is plain visible text. While the planes are apart they carry their names: hardware, network, software.

Transitions have explicit thresholds near section boundaries. Long reading sections hold a composed state. A single object carries across every scene rather than replacing one decorative effect with another. The same rounded aperture opens into the actual project previews. Focusing or hovering a service softly emphasizes its corresponding hardware, network or software plane. Native scrolling controls the camera. Fine-pointer movement introduces a slight change of viewpoint, then all drawing stops when settled. No scroll capture, timeline, autoplay loop or required interaction.

The visual system lives in `assets/css/refresh.css`, loaded last. One continuous navy backdrop sits behind every page. Dark scenes are windows onto it and light sections cover it. Amber marks the main action.

One object, drawn by `assets/js/experience.js`, tells the story of the site. Three planes (hardware, network, software) each carry a third of the same frame and a third of the same line. Loose sparks and small pages are the client's own files. In Perception, scrolling moves the planes through Detail, Relationship and Whole. At Whole the frame closes around the files. Anything inside that touches the frame turns back, and the frame lights where it was touched. A press inside scatters everything, and the frame catches all of it. The same frame surrounds the product picture, each service illustration and the conversation card.

Headings arrive as three offset layers and settle into one. In Perception the heading follows the planes exactly. A light runs once around an example answer or a new blueprint.

The canvas stops drawing when a light section covers it, and slower machines get fewer lines and sparks. Pause motion holds the picture still while scrolling still changes the view. Reduced motion shows the finished frame, without pinned scrolling, and the three view buttons switch between still pictures.

Sound remains optional and off on load. The existing original synthesized chords are enabled only by an explicit click and stop when the tab is hidden. The artwork does not require sound.

The hero also carries a labeled example picture of the product: files, server and answers inside a boundary the client controls. The offer sits in one dark panel after the three traps, with package prices and a path whose day 0 is hardware delivery. Keep its prices and package details aligned with the sovereign AI page.

## Deployment and preview

GitHub Pages serves this buildless site from the repository root on `main`, with the custom domain `groktech.xyz` and HTTPS enforced.

For local review run `node scripts/preview.mjs . 4197`. Private cross-device previews use Tailscale Serve to forward HTTPS to this loopback server. Keep host-specific preview addresses in local task notes. The selected Parallax experience is published from the main branch through GitHub Pages.

After a release, verify the GitHub Pages deployment for the exact commit, compare served assets with the source, and check the live desktop and phone layouts.

## Content

Use first person and no em dashes. No invented region, response promise, clients, certification or outcomes. The owner sources racks and hardware, mounts and cables servers, designs redundant networks and failover, configures virtualization, builds software and automates operations.

The owner is based in Wekiwa Springs, Central Florida, and wants to reach clients in Longwood. Keep the real home base distinct from the service area in visible copy and metadata. The audience includes individuals, small businesses and corporate teams. Do not imply a Longwood office, a fixed service radius, walk-in hours or a response-time promise.

The proof line retains owner-confirmed 21 years in IT, historical 99.99% uptime and experience meeting CMMC Level 2 and ISO 27001 requirements. These are not a future uptime guarantee or an independent certification claim.

Tezos Systems was built for the community and was started in 2026. The “no downtime since 2018” line describes the Tezos network, never tezos.systems. Its image shows the Valley theme with resolved data. Tez Capital is a collaboration between Berry Studio and GrokTech, building and maintaining TezBake, TezPay, TezGov, TezWatch and TezSign, with documentation, support and communications since 2021. Public project images are snapshots, not live dashboards.

The opening leads with “Your AI. Your hardware.”, a quiet “Your answers.” and “Someone local to call.” Its one main button books the free audit at https://calendly.com/groktech. The service page, blueprint and email sit beside it as quiet links. The closing note, “The next line is yours,” points to the same smiling launcher. Optional clipboard controls announce success or select the email when automatic copy fails. Service details remain native, keyboard-accessible disclosures with direct hash links.

The offer carries terms that must stay true or come down: 20% off setup and training for the first three clients in exchange for a case study, two new builds a month, three included extras with dollar values, and answers in under 10 seconds on 20 agreed questions with up to 5 people asking at once, or free work until it does if it misses in the first 30 days. The closed frame also states where files and backups live and that support access is let in by the client and can be locked out. Remove the founding places once three clients have signed. The rent and own comparison uses published ChatGPT Business prices from December 2026 ($20 standard and $100 premium per seat each month, billed yearly, over 36 months). Recheck them when prices change. Basic seats cost less than owning, so do not describe the build as a saving. The offer appears on the homepage and the sovereign AI page: keep both aligned.

Hardware is quoted separately from the fixed project fee for installation and user training. Hosting runs $1,500 to $2,950 a month by server size, power and redundancy, including infrastructure maintenance, independent of optional user support. Rack space in a third-party data center is arranged after a client signs: do not claim to own or operate a facility, or to have a rack in place. The Live-in-30 clock starts at hardware delivery. Monthly support and a higher-tier SLA are scoped and priced by agreement. Do not invent published prices, coverage hours, response targets, resolution guarantees or future uptime commitments. Distinguish a response from a resolution and user training from model fine-tuning. Describe sovereignty through equipment ownership, data locations, administration, approved external services, export and exit arrangements, without claiming universal offline operation or absolute security.

The social preview is `assets/og-sovereign-ai.jpg`, rendered at 1200 by 630 from `assets/og-sovereign-ai.svg`. The vector source outlines the existing Archivo and Instrument Serif fonts; `scripts/social-card.html` displays that source for inspection. Keep the artwork wording aligned with the main offer.

## Verification

Buildless HTML, CSS and JavaScript. Bubblegram is the only external script; the page and existing contact links work independently of it. After asset edits run `node scripts/version-assets.mjs`, then `node scripts/check.mjs`. Review all five scenes at desktop and phone sizes, shorter laptop viewports, keyboard, service hash links, clipboard, sound opt-in and cleanup, motion pause, live reduced-motion changes, canvas failure and no JavaScript. Verify served HTML and asset bytes over the tailnet before handoff.

## Live chat

`index.html` loads Bubblegram's async CDN script immediately before `</body>`, with the project's public key inline. There is no package, component, build step or private credential. Telegram routing and availability messages are managed in Bubblegram. The install guide is https://bubblegram.co/docs/embed-widget.md.

`assets/js/chat.js` progressively enhances the native launcher with a smiling speech bubble, a desktop invitation, keyboard state and Escape dismissal. `assets/css/chat.css` is preloaded and added to the widget's open shadow root, matching the site palette and respecting reduced motion and the site's pause control. The native click handler and unread badge are preserved. These enhancements depend on the vendor's current DOM selectors and open/closed state classes. Missing required elements skip enhancement and preserve the standard widget; state-class changes still require an integration update. Recheck after upstream widget changes. Sound and motion controls are icons in the left gutter on wider screens, with labels on hover or focus, and sit in the footer on phones, leaving chat bottom-right.

Before release, check the launcher after reload, open/close and keyboard focus, desktop and phone layouts, and delivery to/from the linked Telegram group. Loading the launcher alone does not verify Telegram delivery. Attachment availability depends on the Bubblegram plan.

The scenario links, closing note and service-page invitations use `data-chat-open` links. When the widget is available they call the documented `Bubblegram.open()` method; they remain ordinary email links otherwise, so never set their `href` to `#`. The free audit links go straight to Calendly. Hover or keyboard focus quietly outlines the fixed launcher, and closing chat returns focus to the invitation used. The empty chat panel carries the same first-person welcome. `assets/css/conversation.css` styles these page invitations, and `assets/chat-smile.svg` echoes the native launcher's face without adding a second floating control.

## Local search pages

The homepage and service navigation connect five static pages, all editable directly without a build:

- `/services/sovereign-ai/`: hardware ownership, on-premises and hosted deployment, fixed-price setup and user training, optional monthly care, individually agreed SLA terms, data control and handover.
- `/longwood-it-consulting/`: private AI and broader IT services for local audiences, the engagement process and practical questions.
- `/services/it-infrastructure/`: hardware, servers, networking, virtualization, failover and operations.
- `/services/software-integrations/`: custom software, APIs, internal tools and public project evidence.
- `/services/business-automation/`: connected workflows, data handoffs and operational automation.

The case study at `/work/tezos-systems/` is linked from the homepage project entry. Its counts come from the public tezos.systems repository at commit 149d828 on December 30, 2026: 1,901 commits, 717 of them by the automation account, 100 scheduled workflow starts a day, 137 browser suites and 27 that can block a release. Recount them together or leave the dated note. It gives no uptime figure because there is no independent record of one, and it must not be used as evidence for the 99.99% line.

The pages use `assets/css/service-pages.css` for structure and `assets/css/refresh.css` for the look. Each has its own simple hero illustration, and the same chat, email and booking destinations. Content and navigation work without JavaScript. Only the homepage loads the spatial artwork and sound scripts. Preserve the homepage's five-scene structure when adding links or text.

Every indexable page has its own title, description, canonical URL and social metadata. JSON-LD identifies the same Organization and WebSite across pages; service pages add Service, WebPage and visible BreadcrumbList information. Wekiwa Springs is the business locality and Longwood is a service area. Organization markup is deliberate: there is no verified public street address to supply for Google's LocalBusiness rich-result requirements. Do not add invented addresses, phone numbers, ratings, reviews or certifications. FAQ answers are visible HTML, without a promise of FAQ rich results.

`scripts/html-files.mjs` discovers nested public HTML for asset fingerprinting and validation. After edits, run `node scripts/version-assets.mjs` and `node scripts/check.mjs`. Checks cover cross-page fragments, local assets, unique metadata, canonical URLs, structured-data consistency and sitemap coverage. Update sitemap `lastmod` when page content changes. Public project descriptions use existing evidence; new client case studies require real details and permission to publish them.

## Google setup for the owner

The site changes are the website portion of local discovery. Google account ownership, profile verification, indexing and customer reviews are separate steps. These instructions do not mean those steps have been completed. Publish and verify the new pages before submitting their URLs to Google.

1. **Claim an existing Google Business Profile, or create one if none exists.** Search for GrokTech first to avoid duplicates. Use the Google account you intend to retain as the owner. Keep the real business name, GrokTech; do not append search keywords or a city to the business name. Start at <https://business.google.com/>.
2. **Use the correct business model.** Google requires in-person contact with customers. If you visit clients and do not receive customers at your base, use a service-area profile with Longwood as a genuine service area and keep the base address off the public listing. Give Google the real address for verification when requested. Remote-only businesses are not eligible. Do not claim a Longwood storefront unless one actually exists. Follow the verification method Google offers; the owner may need to complete a video or other verification personally.
3. **Complete the profile.** Select the closest available primary category for the work you most want to be hired for; consider Computer consultant if Google offers it and it accurately fits. Add only relevant secondary categories. Include private AI installation, user training and ongoing support alongside IT infrastructure, networking, server installation, software integrations and business automation in Services. Add a business phone if you have one, accurate contact hours, a logo and genuine work photos you are allowed to share. Use `https://groktech.xyz/longwood-it-consulting/` as the website once published. Link `https://calendly.com/groktech` if an appointment field is available.
4. **Verify Search Console.** At <https://search.google.com/search-console/>, add the Domain property `groktech.xyz` and add the exact TXT record Google provides at your DNS provider. If you prefer not to change DNS, a URL-prefix property for `https://groktech.xyz/` can use one of Google's offered verification methods. Verification tokens must come from your account; none have been invented or embedded in this repository.
5. **Submit and inspect.** Submit `https://groktech.xyz/sitemap.xml` in Search Console. Use URL Inspection on the homepage and each new page; check the live test, rendered content and selected canonical, and request indexing after publication. Submission does not guarantee indexing or ranking.
6. **Ask clients for honest reviews.** Use the review link from your verified Business Profile after completed work. Ask consistently, without incentives or filtering requests to only positive experiences. Reply professionally. Add real case studies to the site as approved details become available.
7. **Measure useful inquiries.** Check Search Console queries and landing pages, and Business Profile performance. Record how new inquiries found you and whether they became relevant conversations or projects. No analytics account or tracking script is configured by these site changes. Bookings, completed chat conversations and email inquiries are more useful than page views alone.

Suggested Business Profile description, to review and paste after eligibility and verification are established:

> GrokTech provides private AI installation, training and support for individuals, businesses and corporate teams in Longwood and Central Florida. Based in Wekiwa Springs, I source customer-owned hardware, install it on-premises or host it in a professional data center, and teach you how to use it. Setup and training have a fixed project price; hardware, hosting and optional monthly care are quoted separately. I also work across infrastructure, software integrations and automation. You work directly with the person doing the work.

Official guidance checked October 13, 2026:

- Business eligibility: <https://support.google.com/business/answer/13763036>
- Service areas and public address handling: <https://support.google.com/business/answer/9157481>
- Local ranking factors: <https://support.google.com/business/answer/7091>
- Verification: <https://support.google.com/business/answer/7107242>
- Search Console ownership verification: <https://support.google.com/webmasters/answer/9008080>
- URL Inspection and indexing: <https://support.google.com/webmasters/answer/9012289>
- Organization markup: <https://developers.google.com/search/docs/appearance/structured-data/organization>
- Google review guidance: <https://support.google.com/business/answer/3474122>
