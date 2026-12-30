import {
  AmbiguityCategory,
  AmbiguityItem,
  ContradictionItem,
  ForkOption,
  HighlightKind,
  MissingInfoItem,
} from '../types/briefready';
import { generateId } from './utils';

export const SAMPLE_BRIEF_TEXT =
  'We need a modern e-commerce website similar to Amazon. It should be very user-friendly, include advanced search, support multiple payment options, load quickly, and be completed as soon as possible. We also need an admin panel with everything necessary.';

interface RuleDefinition {
  id: string;
  pattern: RegExp;
  category: AmbiguityCategory;
  kind: HighlightKind;
  isCritical: boolean;
  priority: number; // Higher wins overlapping spans
  contextSkip?: (text: string, start: number, end: number) => boolean;
  explanation: string;
  suggestedQuestion: string;
  impactSummary: string;
  buildForks: () => Omit<ForkOption, 'id'>[];
}

const MODERN_WEBSITE_FORKS = (): Omit<ForkOption, 'id'>[] => [
  {
    label: 'Option A',
    title: 'Template-based design',
    description:
      'Adapt an established responsive storefront template with your logo, typography, and brand colors for a fast, predictable launch.',
    deliverables: [
      'Configured responsive storefront theme',
      'Core homepage, catalog, product, and checkout layouts',
      'Basic color, typography, and media customization',
    ],
    exclusions: [
      'Bespoke illustration or motion systems',
      'Custom layout architecture from scratch',
    ],
    estimatedHours: 20,
    complexity: 'Low',
    dependencies: ['Client logo and product imagery', 'Final copy deck'],
    selectedForDiscussion: false,
  },
  {
    label: 'Option B',
    title: 'Custom-designed interface',
    description:
      'Design a tailored visual system in Figma with bespoke page layouts, refined micro-interactions, and purposeful motion transitions.',
    deliverables: [
      'Custom design system and component library',
      'Bespoke desktop and mobile UI for every core flow',
      'Interactive micro-animations and polished transitions',
      'Two structured design review rounds',
    ],
    exclusions: [
      'Original 3D product renders',
      'Ongoing post-launch creative retainers',
    ],
    estimatedHours: 55,
    complexity: 'High',
    dependencies: ['Stakeholder design sign-off', 'UX prototype approval'],
    selectedForDiscussion: false,
  },
  {
    label: 'Option C',
    title: 'Brand-oriented redesign',
    description:
      'Translate your existing brand guidelines into a cohesive digital storefront without inventing a new visual identity from scratch.',
    deliverables: [
      'Brand guideline translation to web tokens',
      'Custom visual adaptation of key landing and product templates',
      'Responsive styling and accessibility contrast tuning',
    ],
    exclusions: [
      'Brand strategy or identity creation',
      'Heavy experimental animation libraries',
    ],
    estimatedHours: 40,
    complexity: 'Medium',
    dependencies: ['Complete brand guidelines PDF/Figma', 'Approved asset kit'],
    selectedForDiscussion: false,
  },
];

const RULES: RuleDefinition[] = [
  // Multi-word high-priority phrases first
  {
    id: 'modern-ecommerce-website',
    pattern: /\bmodern(?:\s+e-?commerce)?\s+website\b/gi,
    category: 'Design',
    kind: 'ambiguity',
    isCritical: false,
    priority: 100,
    contextSkip: (text, start) => {
      const before = text.slice(Math.max(0, start - 15), start).toLowerCase();
      return before.includes('non-');
    },
    explanation:
      '"Modern website" carries very different expectations across stakeholders — it could mean a clean off-the-shelf theme, a fully bespoke animated interface, or translating existing brand guidelines.',
    suggestedQuestion:
      'When you describe a "modern website", which direction matches your expectation and budget: adapting a proven template, translating existing brand guidelines, or designing a fully custom interface?',
    impactSummary: 'Visual design effort swings between 20 and 55 estimated hours (+35h gap).',
    buildForks: MODERN_WEBSITE_FORKS,
  },
  {
    id: 'like-amazon',
    pattern: /\b(?:similar to|like)\s+(?:amazon|shopify|etsy|ebay)\b/gi,
    category: 'Reference',
    kind: 'reference',
    isCritical: true,
    priority: 105,
    explanation:
      'Referencing a global marketplace like Amazon implies massive invisible scope (multi-vendor payouts, logistics, recommendations, reviews, fraud rules). Clarifying which exact feature matters most prevents severe scope creep.',
    suggestedQuestion:
      'Which specific aspects of Amazon are essential for v1 — is it the catalog layout, checkout speed, customer reviews, or multi-vendor marketplace features?',
    impactSummary: 'Core single-storefront vs. multi-vendor marketplace can differ by 120+ hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Single-vendor catalog inspiration',
        description:
          'Borrow Amazon’s clear product grid, breadcrumb navigation, and streamlined cart — without multi-vendor complexity.',
        deliverables: [
          'Category browsing & structured product detail pages',
          'Single-merchant inventory and order flow',
          'Basic customer accounts and order history',
        ],
        exclusions: ['Third-party seller onboarding', 'AI recommendation engine', 'Warehouse logistics'],
        estimatedHours: 36,
        complexity: 'Medium',
        dependencies: ['Product taxonomy and SKU list'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Enhanced shopping experience',
        description:
          'Include verified customer reviews, wishlists, related product rules, and saved payment/address profiles.',
        deliverables: [
          'All single-vendor catalog features',
          'Moderated reviews & star ratings',
          'Wishlists and rule-based related items',
          'One-click repeat ordering',
        ],
        exclusions: ['Multi-vendor split payouts', 'Live shipping carrier auctions'],
        estimatedHours: 72,
        complexity: 'High',
        dependencies: ['Review moderation workflow', 'Transactional email provider'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option C',
        title: 'Multi-vendor marketplace',
        description:
          'Support external sellers with individual dashboards, commission rules, split payouts, and per-vendor fulfillment.',
        deliverables: [
          'Seller registration & verification portal',
          'Split-payout checkout integration',
          'Vendor inventory and fulfillment consoles',
          'Platform commission & dispute controls',
        ],
        exclusions: ['Native mobile apps', 'International customs automation'],
        estimatedHours: 165,
        complexity: 'High',
        dependencies: ['Legal marketplace terms', 'Stripe Connect or equivalent approval'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'like-netflix',
    pattern: /\b(?:similar to|like)\s+(?:netflix|spotify|youtube)\b/gi,
    category: 'Reference',
    kind: 'reference',
    isCritical: true,
    priority: 105,
    explanation:
      'Streaming platform references span simple curated content libraries all the way to adaptive bitrate encoding and personalized recommendation engines.',
    suggestedQuestion:
      'Which core part of this reference matters for launch — the visual browsing experience, subscription access, or custom video/audio streaming infrastructure?',
    impactSummary: 'Embedded playback vs. adaptive streaming architecture varies by 80+ hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Curated library UI with hosted embeds',
        description: 'Deliver the clean browsing rows and playback experience using a managed video host (e.g., Mux, Vimeo).',
        deliverables: ['Row-based catalog UI', 'Embedded player & continue watching', 'Basic playlists'],
        exclusions: ['Custom CDN encoding pipeline', 'DRM licensing'],
        estimatedHours: 32,
        complexity: 'Medium',
        dependencies: ['Managed video hosting account'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Subscription streaming portal',
        description: 'Add gated membership tiers, watch history sync across devices, and curated editorial collections.',
        deliverables: ['Subscription billing & access gates', 'Cross-device watch progress', 'Search & genre filtering'],
        exclusions: ['ML recommendation training', 'Offline mobile downloads'],
        estimatedHours: 78,
        complexity: 'High',
        dependencies: ['Payment processor & content licensing'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'like-airbnb',
    pattern: /\b(?:similar to|like)\s+(?:airbnb|uber|booking\.com)\b/gi,
    category: 'Reference',
    kind: 'reference',
    isCritical: true,
    priority: 105,
    explanation:
      'Two-sided booking references imply calendars, availability locking, host verification, payouts, and dispute policies unless scoped carefully.',
    suggestedQuestion:
      'Do you need a simple inquiry/booking calendar for one operator, or a full two-sided marketplace with host onboarding and escrow payouts?',
    impactSummary: 'Direct booking vs. two-sided marketplace can add 110+ estimated hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Single-operator listing & booking',
        description: 'Clean listing cards, map pins, availability dates, and instant checkout for your own inventory.',
        deliverables: ['Listing catalog & detail views', 'Date availability calendar', 'Direct booking checkout'],
        exclusions: ['External host accounts', 'Split payout escrow'],
        estimatedHours: 48,
        complexity: 'Medium',
        dependencies: ['Inventory photos and pricing rules'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Two-sided marketplace',
        description: 'Full host/guest accounts, messaging, review exchange, cancellation rules, and payout scheduling.',
        deliverables: ['Host & guest portals', 'In-app messaging', 'Automated payout & refund rules', 'Two-way reviews'],
        exclusions: ['ID verification biometrics', 'Native iOS/Android apps'],
        estimatedHours: 145,
        complexity: 'High',
        dependencies: ['Payment escrow provider', 'Cancellation & legal policies'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'advanced-search',
    pattern: /\badvanced\s+search\b/gi,
    category: 'Functionality',
    kind: 'ambiguity',
    isCritical: false,
    priority: 95,
    explanation:
      '"Advanced search" could range from simple keyword and category filters to typo-tolerant instant search with weighted facets, synonyms, and autocomplete.',
    suggestedQuestion:
      'Which search capabilities are required at launch: keyword + basic filters, multi-attribute faceted search with autocomplete, or typo-tolerant AI/semantic ranking?',
    impactSummary: 'Basic filtering vs. dedicated search engine adds 12 to 44 estimated hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Keyword & core filter search',
        description: 'Server-side query by product title/SKU with price range, category, and sort dropdowns.',
        deliverables: ['Search bar with submit results', 'Category, price, and availability filters', 'Empty state suggestions'],
        exclusions: ['Typo tolerance', 'Autocomplete dropdown', 'Synonym dictionary'],
        estimatedHours: 14,
        complexity: 'Low',
        dependencies: ['Clean product category metadata'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Instant faceted search',
        description: 'Integrate a search index (Algolia/Meilisearch) with live autocomplete, typo tolerance, and dynamic attribute counts.',
        deliverables: ['Dedicated search indexing pipeline', 'As-you-type autocomplete suggestions', 'Multi-facet filtering with counts', 'Typo tolerance and synonyms'],
        exclusions: ['Visual image search', 'Conversational AI shopping assistant'],
        estimatedHours: 36,
        complexity: 'Medium',
        dependencies: ['Hosted search service account', 'Structured attribute schema'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option C',
        title: 'Semantic & personalized search',
        description: 'Combine full-text search with natural-language intent parsing and click-history ranking.',
        deliverables: ['Vector/semantic indexing layer', 'Natural language query handling', 'Ranking analytics & tuning dashboard'],
        exclusions: ['Voice search hardware integration'],
        estimatedHours: 58,
        complexity: 'High',
        dependencies: ['Search analytics baseline', 'Ongoing relevance tuning budget'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'multiple-payments',
    pattern: /\bmultiple\s+payment\s+(?:options|methods|gateways)\b/gi,
    category: 'Quantity',
    kind: 'ambiguity',
    isCritical: false,
    priority: 95,
    explanation:
      'Supporting cards and digital wallets through one unified provider is straightforward, while integrating separate regional gateways, BNPL, or bank transfers significantly increases QA and compliance work.',
    suggestedQuestion:
      'Which exact payment methods and regions must be supported at launch (e.g., Stripe cards + Apple Pay/Google Pay, PayPal, UPI, or Buy Now Pay Later)?',
    impactSummary: 'Unified wallet checkout vs. multi-gateway integration ranges from 12 to 42 hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Single processor with wallets',
        description: 'Use Stripe Checkout (or equivalent) to cover major credit/debit cards, Apple Pay, and Google Pay in one flow.',
        deliverables: ['Card & digital wallet checkout', 'Order confirmation webhooks', 'Standard refund handling'],
        exclusions: ['Separate third-party gateways', 'Offline invoicing or COD reconciliation'],
        estimatedHours: 12,
        complexity: 'Low',
        dependencies: ['Verified merchant account'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Multi-method regional checkout',
        description: 'Support cards, PayPal, one BNPL provider (e.g., Klarna), and local payment rails with unified reconciliation.',
        deliverables: ['Primary card gateway + PayPal integration', 'BNPL widget on product/checkout pages', 'Multi-method webhook reconciliation & receipts'],
        exclusions: ['Cryptocurrency payments', 'Custom PCI-DSS Level 1 vaulting'],
        estimatedHours: 28,
        complexity: 'Medium',
        dependencies: ['Merchant approval for each provider', 'Target countries confirmed'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option C',
        title: 'Enterprise multi-currency & B2B billing',
        description: 'Multi-currency pricing, purchase orders, tax engine automation, and fallback gateway routing.',
        deliverables: ['Multi-currency checkout & rounding', 'Automated tax calculation', 'Net-30 invoice workflow', 'Payment retry & fallback handling'],
        exclusions: ['Custom treasury or FX hedging'],
        estimatedHours: 48,
        complexity: 'High',
        dependencies: ['Tax compliance rules', 'Accounting system endpoints'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'everything-necessary',
    pattern: /\beverything\s+necessary\b/gi,
    category: 'Scope',
    kind: 'critical',
    isCritical: true,
    priority: 100,
    explanation:
      'Open-ended scope language like "everything necessary" leaves room for unbounded expectations around permissions, reports, refunds, coupons, audit logs, and CMS controls.',
    suggestedQuestion:
      'To keep launch realistic, which exact admin workflows are must-haves for day one (e.g., products, orders, customers, refunds, coupons, role permissions, analytics)?',
    impactSummary: 'Open-ended admin panels can quietly expand from 24h to 95+ hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Essential CRUD admin panel',
        description: 'Practical back-office tools to add/edit products, adjust stock, view orders, and update fulfillment status.',
        deliverables: ['Product & inventory management', 'Order list & status updates', 'Basic customer directory', 'Single admin login'],
        exclusions: ['Role-based permissions', 'Advanced BI dashboards', 'Automated refund workflows'],
        estimatedHours: 24,
        complexity: 'Low',
        dependencies: ['Core data schema confirmed'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Operations-ready admin suite',
        description: 'Adds promotions, refund processing, CSV exports, staff role permissions, and a concise revenue overview.',
        deliverables: ['All essential CRUD modules', 'Discount & coupon manager', 'Refund & cancellation actions', 'Staff roles (Admin / Fulfillment / Support)', 'Sales summary & CSV export'],
        exclusions: ['Custom report builder', 'ERP / warehouse two-way sync'],
        estimatedHours: 54,
        complexity: 'Medium',
        dependencies: ['Role permission matrix', 'Return/refund policy rules'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option C',
        title: 'Full commerce operations platform',
        description: 'Includes audit logs, bulk catalog imports, automated email triggers, CMS page builder, and custom analytics.',
        deliverables: ['Operations-ready suite', 'Immutable activity audit log', 'Bulk CSV/API catalog importer', 'Editorial CMS banners & landing controls', 'Cohort & margin dashboards'],
        exclusions: ['Custom accounting ledger replacement'],
        estimatedHours: 96,
        complexity: 'High',
        dependencies: ['External BI/ERP documentation', 'Security audit requirements'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'as-soon-as-possible',
    pattern: /\bas\s+soon\s+as\s+possible\b|\bASAP\b/gi,
    category: 'Timeline',
    kind: 'critical',
    isCritical: true,
    priority: 100,
    explanation:
      'Urgency phrases like "as soon as possible" do not establish a launch date, milestone sequence, or review turnaround SLA. Without a real date, planning capacity and trade-offs is impossible.',
    suggestedQuestion:
      'Is there a hard target launch date (or business event) driving the schedule, and are you open to phasing non-essential features into a v1.1 release to hit it?',
    impactSummary: 'Timeline directly dictates whether scope must be phased or staffed with parallel engineers.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Rapid MVP launch (4–5 weeks)',
        description: 'Focus strictly on core browsing, checkout, and basic admin to reach real customers quickly.',
        deliverables: ['Core storefront & checkout', 'Essential admin workflows', 'Production launch checklist'],
        exclusions: ['Custom animations', 'Advanced multi-facet search', 'Secondary integrations'],
        estimatedHours: 90,
        complexity: 'Medium',
        dependencies: ['48-hour client feedback SLA', 'Final content ready week 1'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Balanced phased delivery (8–10 weeks)',
        description: 'Ship a polished v1 storefront first, then follow with enhanced search, reviews, and operations tooling in phase 2.',
        deliverables: ['Phase 1: Polished launchable store', 'Phase 2: Advanced search & admin extras', 'Structured QA and staging UAT'],
        exclusions: ['Unscoped mid-sprint feature pivots'],
        estimatedHours: 160,
        complexity: 'Medium',
        dependencies: ['Weekly milestone sign-offs'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option C',
        title: 'Accelerated full build (parallel track)',
        description: 'Compresses a larger scope using parallel design and engineering tracks, increasing coordination overhead.',
        deliverables: ['Full v1 scope with custom UI', 'Concurrent QA automation', 'Dedicated launch support window'],
        exclusions: ['Open-ended exploratory revisions'],
        estimatedHours: 210,
        complexity: 'High',
        dependencies: ['Dedicated daily stakeholder access', 'Increased staffing budget'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'user-friendly',
    pattern: /\buser[- ]friendly\b/gi,
    category: 'Functionality',
    kind: 'ambiguity',
    isCritical: false,
    priority: 80,
    explanation:
      '"User-friendly" is subjective. It could mean clean responsive usability, WCAG accessibility compliance, or formal user testing and iterative UX research.',
    suggestedQuestion:
      'What does "user-friendly" mean for your audience — mobile-first simplicity, specific accessibility standards (e.g., WCAG AA), or validated usability testing with real shoppers?',
    impactSummary: 'Adding formal usability testing and full WCAG AA audits adds 14–30 estimated hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Standard UX best practices',
        description: 'Clear navigation hierarchy, readable typography, intuitive mobile forms, and helpful error messages.',
        deliverables: ['Mobile-first responsive layouts', 'Clear checkout steps & validation', 'Consistent interaction states'],
        exclusions: ['Formal screen-reader audit', 'Moderated user interviews'],
        estimatedHours: 10,
        complexity: 'Low',
        dependencies: ['Representative sample content'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Accessibility-verified UX (WCAG AA)',
        description: 'Engineer keyboard navigation, semantic landmarks, color contrast verification, and ARIA labels across key journeys.',
        deliverables: ['WCAG 2.1 AA contrast & focus audit', 'Keyboard & screen-reader tested checkout', 'Accessible component guidelines'],
        exclusions: ['External legal certification'],
        estimatedHours: 24,
        complexity: 'Medium',
        dependencies: ['Approved brand color palette'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option C',
        title: 'Research-validated UX iteration',
        description: 'Run interactive prototype testing with target users before development and refine friction points based on evidence.',
        deliverables: ['Clickable usability prototype', '5–8 moderated user test sessions', 'Prioritized UX findings & revisions'],
        exclusions: ['Ongoing post-launch A/B testing'],
        estimatedHours: 40,
        complexity: 'High',
        dependencies: ['Access to target customer participants'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'load-quickly',
    pattern: /\bload(?:s|ing)?\s+quickly\b/gi,
    category: 'Functionality',
    kind: 'ambiguity',
    isCritical: false,
    priority: 80,
    explanation:
      '"Load quickly" lacks measurable targets. Teams need concrete numbers (like Lighthouse scores or Largest Contentful Paint under 2.5s) and clarity on target devices and networks.',
    suggestedQuestion:
      'Do you have a specific performance target or SLA (for example, LCP under 2.5s on 4G mobile or Lighthouse Performance 90+), or is standard web optimization sufficient?',
    impactSummary: 'Basic asset hygiene vs. engineered edge performance differs by 8–26 hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Baseline web performance',
        description: 'Optimize image compression, lazy-loading, code splitting, and browser caching for solid everyday speed.',
        deliverables: ['Responsive image formats (WebP/AVIF)', 'Route-level code splitting', 'Standard CDN caching headers'],
        exclusions: ['Strict Core Web Vitals SLA', 'Global edge rendering'],
        estimatedHours: 8,
        complexity: 'Low',
        dependencies: ['Reasonable media asset sizes'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Core Web Vitals target (LCP < 2.5s)',
        description: 'Tune server responses, critical CSS, font loading, and third-party scripts against automated mobile benchmarks.',
        deliverables: ['Automated Lighthouse CI checks', 'LCP < 2.5s & CLS < 0.1 tuning on key pages', 'Third-party script audit & deferral'],
        exclusions: ['Custom global multi-region database replicas'],
        estimatedHours: 22,
        complexity: 'Medium',
        dependencies: ['Hosting tier with edge CDN support'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option C',
        title: 'High-traffic edge architecture',
        description: 'Design for flash-sale spikes with edge caching, pre-rendered catalog paths, load testing, and real-user telemetry.',
        deliverables: ['Edge/ISR caching architecture', 'Synthetic load test report', 'Real-user monitoring (RUM) setup'],
        exclusions: ['Dedicated 24/7 SRE retainer'],
        estimatedHours: 38,
        complexity: 'High',
        dependencies: ['Expected peak concurrent traffic estimate'],
        selectedForDiscussion: false,
      },
    ],
  },
  // General contextual fallbacks (lower priority so multi-word phrases always win)
  {
    id: 'modern-general',
    pattern: /\bmodern\b/gi,
    category: 'Design',
    kind: 'ambiguity',
    isCritical: false,
    priority: 40,
    contextSkip: (text, _start, end) => {
      const after = text.slice(end, end + 20).toLowerCase();
      return /^\s*(browser|browsers|javascript|stack|api|apis|encryption)/.test(after);
    },
    explanation:
      'Design adjectives like "modern" mean different things to different teams — ranging from a clean template refresh to custom motion-driven UI.',
    suggestedQuestion:
      'Can you share 2–3 examples of visual styles you like, and clarify whether you prefer a customized template, brand guideline adaptation, or fully bespoke design?',
    impactSummary: 'Visual direction typically shifts design effort by 20–35 estimated hours.',
    buildForks: MODERN_WEBSITE_FORKS,
  },
  {
    id: 'design-adjectives',
    pattern: /\b(?:beautiful|professional|attractive|clean\s+and\s+simple|stunning|sleek)\b/gi,
    category: 'Design',
    kind: 'ambiguity',
    isCritical: false,
    priority: 35,
    explanation:
      'Aesthetic descriptors are subjective without visual benchmarks or brand rules, creating risk of extra revision rounds during design review.',
    suggestedQuestion:
      'Do you have existing brand guidelines or 2–3 reference sites that reflect the visual polish you want?',
    impactSummary: 'Clarifying visual references reduces rework cycles by 12–24 estimated hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Clean UI kit styling',
        description: 'Apply a refined component library tuned to your logo and color palette.',
        deliverables: ['Consistent visual tokens', 'Responsive page layouts'],
        exclusions: ['Custom illustrations or bespoke art direction'],
        estimatedHours: 16,
        complexity: 'Low',
        dependencies: ['Logo and primary brand colors'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Art-directed custom UI',
        description: 'Create custom layouts, editorial typography hierarchy, and bespoke visual accents with structured feedback rounds.',
        deliverables: ['Custom Figma design system', 'Two review rounds', 'Component specs'],
        exclusions: ['Brand identity creation'],
        estimatedHours: 42,
        complexity: 'Medium',
        dependencies: ['Visual references agreed upfront'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'simple-general',
    pattern: /\bsimple\b/gi,
    category: 'Design',
    kind: 'ambiguity',
    isCritical: false,
    priority: 25,
    contextSkip: (text, start) => {
      const before = text.slice(Math.max(0, start - 10), start).toLowerCase();
      return before.includes('not ') || before.includes('hardly ');
    },
    explanation:
      '"Simple" often hides trade-offs — simplified visually for end users can still require complex automation underneath.',
    suggestedQuestion: 'Do you mean a minimal feature set for v1, or a minimal visual interface on top of rich backend logic?',
    impactSummary: 'Scope clarity prevents hidden backend work from slipping into "simple" requests.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Minimal v1 feature set',
        description: 'Only core actions, fewer screens, and direct linear flows.',
        deliverables: ['Streamlined core flows', 'Reduced maintenance surface'],
        exclusions: ['Optional power-user workflows'],
        estimatedHours: 18,
        complexity: 'Low',
        dependencies: ['Prioritized feature list'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Minimal UI over automated logic',
        description: 'Clean calm UI that automates complex rules behind the scenes.',
        deliverables: ['Guided minimal UI', 'Automated validation & rules engine'],
        exclusions: ['Manual override dashboards'],
        estimatedHours: 44,
        complexity: 'Medium',
        dependencies: ['Documented business rules'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'functional-adjectives',
    pattern: /\b(?:automated|seamless|powerful|intuitive|smart|robust)\b/gi,
    category: 'Functionality',
    kind: 'ambiguity',
    isCritical: false,
    priority: 45,
    contextSkip: (text, _start, end) => {
      const after = text.slice(end, end + 15).toLowerCase();
      return /^\s*(test|tests|testing)/.test(after);
    },
    explanation:
      'Capability adjectives describe a desired feeling rather than verifiable behavior. Engineers need explicit rules, triggers, and integration boundaries.',
    suggestedQuestion:
      'Which specific manual steps or workflows should this capability handle automatically, and what constitutes a successful outcome?',
    impactSummary: 'Ambiguous automation often expands scope by 15–40 estimated hours.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Guided rule-based workflow',
        description: 'Implement clear triggers and predictable status transitions using simple rules.',
        deliverables: ['Configurable rule triggers', 'Basic status notifications'],
        exclusions: ['Predictive AI or third-party orchestration'],
        estimatedHours: 18,
        complexity: 'Low',
        dependencies: ['Clear if/then business rules'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Deep integrated automation',
        description: 'Connect external services via webhooks/APIs with retry handling, error logs, and manual fallback tools.',
        deliverables: ['Two-way API integration', 'Retry queue & failure alerts', 'Admin override controls'],
        exclusions: ['Custom ML model training'],
        estimatedHours: 46,
        complexity: 'High',
        dependencies: ['External API keys & rate limit specs'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'timeline-general',
    pattern: /\b(?:quickly|soon|immediately|urgent|urgently|right away)\b/gi,
    category: 'Timeline',
    kind: 'critical',
    isCritical: true,
    priority: 50,
    contextSkip: (text, start) => {
      const before = text.slice(Math.max(0, start - 10), start).toLowerCase();
      return before.includes('load ') || before.includes('loads ') || before.includes('loading ');
    },
    explanation:
      'Relative timeline words do not define a calendar deadline, milestone schedule, or review turnaround expectations.',
    suggestedQuestion:
      'What exact target launch date are you aiming for, and which features can shift to Phase 2 if needed?',
    impactSummary: 'Without a firm date, delivery sequencing and staffing cannot be locked.',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Phased MVP timeline (4–6 weeks)',
        description: 'Deliver core value first with non-essential enhancements scheduled right after launch.',
        deliverables: ['Core v1 scope', 'Launch readiness QA'],
        exclusions: ['Secondary phase-2 requests'],
        estimatedHours: 80,
        complexity: 'Medium',
        dependencies: ['Rapid stakeholder feedback'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Standard full-scope timeline (8–12 weeks)',
        description: 'Complete design, build, integration, and QA together before public launch.',
        deliverables: ['Complete v1 scope', 'Full QA cycle & UAT'],
        exclusions: ['Unplanned scope additions'],
        estimatedHours: 145,
        complexity: 'Medium',
        dependencies: ['Milestone approvals'],
        selectedForDiscussion: false,
      },
    ],
  },
  {
    id: 'quantity-general',
    pattern: /\b(?:multiple|several|many|unlimited)\b/gi,
    category: 'Quantity',
    kind: 'ambiguity',
    isCritical: false,
    priority: 40,
    contextSkip: (text, _start, end) => {
      const after = text.slice(end, end + 20).toLowerCase();
      return /^\s*payment/.test(after);
    },
    explanation:
      'Unspecified quantities leave database limits, pricing tiers, UI pagination, and testing matrices undefined.',
    suggestedQuestion:
      'Can you provide an expected range or concrete upper bound for this item (for example, 3–5 vs. 100+)?',
    impactSummary: 'Concrete counts determine architecture limits and testing effort (+10–30h).',
    buildForks: () => [
      {
        label: 'Option A',
        title: 'Fixed starter limit (up to 5)',
        description: 'Optimize UI and QA around a small, predictable set of items.',
        deliverables: ['Clean UI for up to 5 entries', 'Basic validation'],
        exclusions: ['Bulk management & pagination'],
        estimatedHours: 10,
        complexity: 'Low',
        dependencies: ['List of initial items'],
        selectedForDiscussion: false,
      },
      {
        label: 'Option B',
        title: 'Scalable dynamic collection',
        description: 'Support pagination, filtering, search, and performance safeguards for large or growing counts.',
        deliverables: ['Paginated/virtualized list views', 'Rate & size safeguards', 'Bulk operations'],
        exclusions: ['Uncapped SLA without infrastructure tier'],
        estimatedHours: 28,
        complexity: 'Medium',
        dependencies: ['Peak volume estimate'],
        selectedForDiscussion: false,
      },
    ],
  },
];

interface RawMatch {
  rule: RuleDefinition;
  start: number;
  end: number;
  phrase: string;
}

export interface AnalysisOutput {
  ambiguities: AmbiguityItem[];
  missingInfo: MissingInfoItem[];
  contradictions: ContradictionItem[];
}

/**
 * Analyzes client brief text using contextual rules.
 * Guarantees exact start/end positions verified directly against originalBrief.
 */
export function analyzeBrief(
  text: string,
  meta: {
    deadline?: string;
    budget?: string;
    existingAmbiguities?: AmbiguityItem[];
    existingMissing?: MissingInfoItem[];
  } = {}
): AnalysisOutput {
  const cleaned = text ?? '';
  if (!cleaned.trim()) {
    return { ambiguities: [], missingInfo: [], contradictions: [] };
  }

  const candidates: RawMatch[] = [];

  for (const rule of RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let m: RegExpExecArray | null;
    while ((m = regex.exec(cleaned)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (rule.contextSkip && rule.contextSkip(cleaned, start, end)) {
        continue;
      }
      // Guarantee literal exact slice
      const exactPhrase = cleaned.slice(start, end);
      if (exactPhrase.length > 0) {
        candidates.push({ rule, start, end, phrase: exactPhrase });
      }
      if (m[0].length === 0) regex.lastIndex++;
    }
  }

  // Sort by priority desc, then span length desc, then position asc
  candidates.sort((a, b) => {
    if (b.rule.priority !== a.rule.priority) return b.rule.priority - a.rule.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  // Resolve overlaps greedily
  const accepted: RawMatch[] = [];
  for (const cand of candidates) {
    const overlaps = accepted.some((acc) => cand.start < acc.end && cand.end > acc.start);
    if (!overlaps) accepted.push(cand);
  }

  // Sort final matches in reading order
  accepted.sort((a, b) => a.start - b.start);

  // Preserve state of matching existing ambiguities if phrase/text didn't change
  const existingByPhrase = new Map<string, AmbiguityItem>();
  for (const ex of meta.existingAmbiguities ?? []) {
    existingByPhrase.set(ex.phrase.toLowerCase(), ex);
  }

  const ambiguities: AmbiguityItem[] = accepted.map((match) => {
    const existing = existingByPhrase.get(match.phrase.toLowerCase());
    if (existing) {
      return {
        ...existing,
        phrase: match.phrase,
        start: match.start,
        end: match.end,
        kind: existing.status === 'resolved' ? 'resolved' : match.rule.kind,
      };
    }

    const forks: ForkOption[] = match.rule.buildForks().map((f) => ({
      ...f,
      id: generateId('fork'),
    }));

    return {
      id: generateId('amb'),
      phrase: match.phrase,
      start: match.start,
      end: match.end,
      category: match.rule.category,
      kind: match.rule.kind,
      isCritical: match.rule.isCritical,
      explanation: match.rule.explanation,
      suggestedQuestion: match.rule.suggestedQuestion,
      impactSummary: match.rule.impactSummary,
      forks,
      status: 'open',
    };
  });

  const lower = cleaned.toLowerCase();
  const prevMissingMap = new Map((meta.existingMissing ?? []).map((m) => [m.key, m]));

  const makeMissing = (
    key: MissingInfoItem['key'],
    label: string,
    description: string,
    isCritical: boolean,
    suggestedQuestion: string,
    presentInBrief: boolean
  ): MissingInfoItem | null => {
    if (presentInBrief) return null;
    const prev = prevMissingMap.get(key);
    return {
      id: prev?.id ?? generateId('miss'),
      key,
      label,
      description,
      isCritical,
      suggestedQuestion,
      resolved: prev?.resolved ?? false,
    };
  };

  const missingInfoRaw: Array<MissingInfoItem | null> = [
    makeMissing(
      'deliverables',
      'Concrete deliverables list',
      'The request names broad features but does not enumerate exact launch deliverables or formats.',
      true,
      'Which exact deliverables (design files, web storefront, admin app, documentation) are included in v1?',
      /\bdeliverables?\b|\binclude the following\b|\bphase 1 includes\b/.test(lower)
    ),
    makeMissing(
      'pages',
      'Number of pages or screens',
      'No page or screen count is specified, making UI design and QA volume uncertain.',
      false,
      'Roughly how many unique pages or key templates are expected (e.g., Home, Category, Product, Cart, Checkout, Account)?',
      /\b\d+\s*(?:pages?|screens?|views?|templates?)\b/.test(lower)
    ),
    makeMissing(
      'content',
      'Content & copy ownership',
      'It is unclear who will supply product photography, copywriting, legal policies, and SKU data.',
      false,
      'Will your team provide final copy, product imagery, and legal pages, or should we scope content creation?',
      /\bcopywriting\b|\bwe will provide\b|\bclient provides\b|\bcontent ready\b/.test(lower)
    ),
    makeMissing(
      'deadline',
      'Target deadline or launch date',
      'No concrete calendar launch date is included in the request.',
      true,
      'What specific date or milestone window are you targeting for launch?',
      Boolean(meta.deadline?.trim()) ||
        /\b\d{4}-\d{2}-\d{2}\b|\bby\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b|\bin\s+\d+\s+(?:weeks?|months?)\b/.test(
          lower
        )
    ),
    makeMissing(
      'budget',
      'Budget range or investment cap',
      'No budget guidance is provided to anchor interpretation trade-offs.',
      false,
      'What budget range is allocated for v1 so we can recommend the right scope options?',
      Boolean(meta.budget?.trim()) || /\$\s*\d|\bbudget\s+of\b|\busd\b|\beur\b|\bgbp\b/.test(lower)
    ),
    makeMissing(
      'roles',
      'User roles & permissions',
      'Mentioning an admin panel without defining roles leaves access control and security rules undefined.',
      true,
      'What distinct user roles are needed (e.g., Guest, Customer, Fulfillment Staff, Admin, Super Admin)?',
      /\broles?\b|\brbac\b|\bpermissions?\b|\bstaff access\b/.test(lower)
    ),
    makeMissing(
      'technical',
      'Technical & integration requirements',
      'Hosting, tech stack constraints, SEO, analytics, shipping, or ERP integrations are not stated.',
      false,
      'Are there required platforms, hosting providers, or third-party integrations (ERP, shipping, email, analytics)?',
      /\bshopify\b|\bnext\.?js\b|\baws\b|\bvercel\b|\bapi integration\b|\bhosting\b|\btech stack\b/.test(
        lower
      )
    ),
    makeMissing(
      'acceptance',
      'Acceptance criteria & sign-off',
      'No measurable definition of done or stakeholder approval owner is listed.',
      true,
      'What measurable criteria must pass for v1 sign-off, and who has final approval authority?',
      /\bacceptance criteria\b|\bdefinition of done\b|\bsign-?off\b|\bapproved by\b/.test(lower)
    ),
  ];

  const missingInfo = missingInfoRaw.filter((x): x is MissingInfoItem => x !== null);

  // Detect contextual contradictions
  const contradictions: ContradictionItem[] = [];
  const hasUrgency = /\bas soon as possible\b|\basap\b|\bquickly\b|\burgent\b|\bimmediately\b/.test(
    lower
  );
  const hasLargeScope =
    /\bsimilar to amazon\b|\blike amazon\b|\beverything necessary\b|\badvanced search\b|\bmultiple payment\b/.test(
      lower
    );
  if (hasUrgency && hasLargeScope) {
    const phrases: string[] = [];
    const urgencyMatch = cleaned.match(/\bas soon as possible\b|\basap\b|\bquickly\b|\burgent\b/i);
    if (urgencyMatch) phrases.push(urgencyMatch[0]);
    const scopeMatch = cleaned.match(
      /\bsimilar to amazon\b|\blike amazon\b|\beverything necessary\b/i
    );
    if (scopeMatch) phrases.push(scopeMatch[0]);
    contradictions.push({
      id: generateId('ctr'),
      title: 'Urgent timeline vs. broad marketplace scope',
      phrases,
      explanation:
        'Delivering an Amazon-scale feature set or an open-ended admin suite conflicts with an "as soon as possible" launch unless features are phased into v1 and v2.',
      severity: 'critical',
    });
  }

  const hasSimpleAndAdvanced = /\bsimple\b/.test(lower) && /\badvanced\b/.test(lower);
  if (hasSimpleAndAdvanced) {
    contradictions.push({
      id: generateId('ctr'),
      title: 'Simplicity vs. advanced capability',
      phrases: ['simple', 'advanced'],
      explanation:
        'Keeping the experience simple while delivering advanced functionality requires deliberate separation between customer-facing UI and behind-the-scenes controls.',
      severity: 'warning',
    });
  }

  const hasFastAndCustom =
    /\bmodern\b/.test(lower) && /\bload(?:s|ing)? quickly\b/.test(lower) && /\bamazon\b/.test(lower);
  if (hasFastAndCustom) {
    contradictions.push({
      id: generateId('ctr'),
      title: 'Rich visual expectations vs. strict load speed',
      phrases: ['modern', 'load quickly'],
      explanation:
        'Heavy custom animations, large imagery, and marketplace widgets can degrade mobile load times unless performance budgets are agreed up front.',
      severity: 'warning',
    });
  }

  return { ambiguities, missingInfo, contradictions };
}

/**
 * Safely verifies that every highlight range in an ambiguity array still matches originalBrief.
 */
export function verifyHighlightBounds(text: string, item: AmbiguityItem): boolean {
  if (item.start < 0 || item.end > text.length || item.start >= item.end) return false;
  return text.slice(item.start, item.end) === item.phrase;
}
