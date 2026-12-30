import { ActivityEntry, Project } from '../types/briefready';
import { analyzeBrief, SAMPLE_BRIEF_TEXT } from '../lib/analysisEngine';

const NOW = Date.now();
const hoursAgo = (h: number) => new Date(NOW - h * 3600 * 1000).toISOString();

export function createDemoData(): { projects: Project[]; activity: ActivityEntry[] } {
  const analysis = analyzeBrief(SAMPLE_BRIEF_TEXT);

  // Mark "modern e-commerce website" options ready for discussion to guide demo cleanly
  const modernAmb = analysis.ambiguities.find((a) =>
    a.phrase.toLowerCase().includes('modern')
  );
  if (modernAmb) {
    modernAmb.status = 'client_proposed';
    modernAmb.forks = modernAmb.forks.map((f, idx) => ({
      ...f,
      selectedForDiscussion: idx === 0 || idx === 1 || idx === 2,
    }));
  }

  const amazonAmb = analysis.ambiguities.find((a) =>
    a.phrase.toLowerCase().includes('amazon')
  );
  if (amazonAmb) {
    amazonAmb.status = 'awaiting_client';
  }

  const searchAmb = analysis.ambiguities.find((a) =>
    a.phrase.toLowerCase().includes('advanced search')
  );
  if (searchAmb) {
    searchAmb.status = 'awaiting_client';
  }

  const sampleSessionId = 'novacart-demo-session';

  const modernQuestionId = 'q-modern-design';
  const amazonQuestionId = 'q-amazon-scope';
  const searchQuestionId = 'q-advanced-search';

  const novaCart: Project = {
    id: 'proj-novacart',
    name: 'NovaCart — E-commerce Platform',
    clientName: 'NovaCart Retail (Demo)',
    projectType: 'E-commerce Web Application',
    originalBrief: SAMPLE_BRIEF_TEXT,
    deadline: '',
    budget: '',
    hourlyRate: 95,
    isDemo: true,
    createdAt: hoursAgo(48),
    updatedAt: hoursAgo(1),
    lastAnalyzedAt: hoursAgo(3),
    ambiguities: analysis.ambiguities,
    missingInfo: analysis.missingInfo,
    contradictions: analysis.contradictions,
    objectives: [
      'Launch a reliable online storefront for NovaCart’s initial catalog.',
      'Provide fast, frictionless browsing and checkout across desktop and mobile.',
      'Equip the internal team with manageable order and product workflows.',
    ],
    exclusions: [
      'Native iOS and Android applications (not requested for v1).',
      'Warehouse robotics or physical fulfillment hardware.',
      'Third-party marketplace seller payouts unless explicitly approved.',
    ],
    planningAssumptions: [
      'Initial product catalog size is under 1,000 SKUs until confirmed.',
      'Estimated hours shown in Fork Explorer are illustrative planning ranges, not final quotes.',
      'Client supplies final product descriptions, photography, and legal policies unless added to scope.',
    ],
    requirements: [
      {
        id: 'req-ecommerce-core',
        name: 'Core web-based e-commerce storefront',
        description:
          'Build a web-based storefront capable of presenting products, cart, and customer checkout.',
        category: 'Deliverables',
        status: 'Confirmed',
        isCritical: true,
        evidence: [
          {
            id: 'ev-orig-1',
            type: 'original_quote',
            quote: 'We need a modern e-commerce website similar to Amazon.',
            sourceLabel: 'Original client brief (verbatim)',
            recordedAt: hoursAgo(46),
            verifiedBy: 'BriefReady Demo Source Check',
          },
        ],
        updatedAt: hoursAgo(46),
      },
      {
        id: 'req-admin-portal',
        name: 'Back-office admin panel',
        description:
          'Provide an admin interface for managing storefront operations. Exact modules remain open.',
        category: 'Scope',
        status: 'Open',
        isCritical: true,
        linkedAmbiguityId: analysis.ambiguities.find((a) =>
          a.phrase.toLowerCase().includes('everything necessary')
        )?.id,
        evidence: [],
        updatedAt: hoursAgo(3),
      },
      {
        id: 'req-modern-design',
        name: 'Storefront visual design direction',
        description:
          'Define whether the visual system uses a template, brand guideline adaptation, or bespoke animated UI.',
        category: 'Deliverables',
        status: 'Client proposed',
        isCritical: false,
        linkedAmbiguityId: modernAmb?.id,
        proposedText:
          'Option C — Brand-oriented redesign (40 est. hours). Client note: "We already have a brand deck from last quarter and want to adapt it cleanly."',
        evidence: [],
        updatedAt: hoursAgo(2),
      },
      {
        id: 'req-payment-flow',
        name: 'Multi-method payment support',
        description:
          'Support payment options at checkout. Specific gateways and target countries are awaiting confirmation.',
        category: 'Technical',
        status: 'Open',
        isCritical: false,
        linkedAmbiguityId: analysis.ambiguities.find((a) =>
          a.phrase.toLowerCase().includes('payment')
        )?.id,
        evidence: [],
        updatedAt: hoursAgo(3),
      },
      {
        id: 'req-launch-timeline',
        name: 'Confirmed launch schedule',
        description:
          'Replace "as soon as possible" with an agreed calendar launch date and milestone review turnaround.',
        category: 'Timeline',
        status: 'Open',
        isCritical: true,
        linkedAmbiguityId: analysis.ambiguities.find((a) =>
          a.phrase.toLowerCase().includes('as soon as possible')
        )?.id,
        evidence: [],
        updatedAt: hoursAgo(3),
      },
      {
        id: 'req-content-ownership',
        name: 'Product catalog & copy ownership',
        description: 'Document who delivers SKU data, photography, and legal checkout copy.',
        category: 'Responsibilities',
        status: 'Confirmed',
        isCritical: false,
        evidence: [
          {
            id: 'ev-clar-demo-2',
            type: 'client_clarification',
            quote: 'NovaCart marketing will supply final product CSV and hero photos before design kickoff (demo sample note).',
            sourceLabel: 'Demo discovery call note',
            recordedAt: hoursAgo(20),
            verifiedBy: 'Alex Morgan',
          },
        ],
        updatedAt: hoursAgo(20),
      },
      {
        id: 'req-acceptance-signoff',
        name: 'Launch acceptance criteria',
        description: 'Agree on checkout test pass criteria, mobile checks, and final sign-off owner.',
        category: 'Acceptance',
        status: 'Open',
        isCritical: true,
        evidence: [],
        updatedAt: hoursAgo(3),
      },
    ],
    sessions: [
      {
        id: sampleSessionId,
        projectId: 'proj-novacart',
        title: 'Discovery Clarification — Round 1',
        intro:
          'Hi NovaCart team — before we finalize scope and estimates, please clarify which direction best fits your goals for each phrase below.',
        createdAt: hoursAgo(5),
        status: 'submitted',
        submittedAt: hoursAgo(2),
        clientName: 'NovaCart Retail (Demo)',
        questions: [
          {
            id: modernQuestionId,
            ambiguityId: modernAmb?.id,
            phrase: modernAmb?.phrase ?? 'modern e-commerce website',
            question:
              modernAmb?.suggestedQuestion ??
              'Which visual design direction best matches your expectations?',
            options: (modernAmb?.forks ?? []).map((f) => ({
              id: f.id,
              label: f.label,
              title: f.title,
              description: f.description,
              estimatedHours: f.estimatedHours,
            })),
            required: true,
          },
          {
            id: amazonQuestionId,
            ambiguityId: amazonAmb?.id,
            phrase: amazonAmb?.phrase ?? 'similar to Amazon',
            question:
              amazonAmb?.suggestedQuestion ??
              'Which specific features of Amazon are required in v1?',
            options: (amazonAmb?.forks ?? []).map((f) => ({
              id: f.id,
              label: f.label,
              title: f.title,
              description: f.description,
              estimatedHours: f.estimatedHours,
            })),
            required: true,
          },
          {
            id: searchQuestionId,
            ambiguityId: searchAmb?.id,
            phrase: searchAmb?.phrase ?? 'advanced search',
            question:
              searchAmb?.suggestedQuestion ??
              'What level of search capability do you expect at launch?',
            options: (searchAmb?.forks ?? []).map((f) => ({
              id: f.id,
              label: f.label,
              title: f.title,
              description: f.description,
              estimatedHours: f.estimatedHours,
            })),
            required: false,
          },
        ],
        answers: [
          {
            questionId: modernQuestionId,
            selectedOptionId: modernAmb?.forks[2]?.id,
            selectedOptionTitle: modernAmb?.forks[2]?.title ?? 'Brand-oriented redesign',
            customAnswer: '',
            comment:
              'We already have a brand deck from last quarter and want to adapt it cleanly rather than starting from scratch. (Demo response)',
            submittedAt: hoursAgo(2),
            reviewStatus: 'pending',
          },
        ],
      },
    ],
    decisionHistory: [
      {
        id: 'dec-demo-1',
        sessionId: sampleSessionId,
        questionId: modernQuestionId,
        phrase: modernAmb?.phrase ?? 'modern e-commerce website',
        action: 'submitted',
        summary:
          'Client proposed "Brand-oriented redesign" with supporting comment (awaiting freelancer review).',
        timestamp: hoursAgo(2),
      },
    ],
  };

  const harborBrief =
    'Build a clean and simple booking portal for Harbor Clinic with multiple appointment types. It must feel professional and launch soon.';
  const harborAnalysis = analyzeBrief(harborBrief, { deadline: '2027-02-15', budget: '$8,000 – $12,000' });

  const harborClinic: Project = {
    id: 'proj-harbor',
    name: 'Harbor Clinic — Patient Portal',
    clientName: 'Harbor Health Group (Demo)',
    projectType: 'Web Portal',
    originalBrief: harborBrief,
    deadline: '2027-02-15',
    budget: '$8,000 – $12,000',
    hourlyRate: 95,
    isDemo: true,
    createdAt: hoursAgo(96),
    updatedAt: hoursAgo(14),
    lastAnalyzedAt: hoursAgo(14),
    ambiguities: harborAnalysis.ambiguities,
    missingInfo: harborAnalysis.missingInfo,
    contradictions: harborAnalysis.contradictions,
    objectives: ['Allow patients to book and reschedule clinic appointments online.'],
    exclusions: ['Electronic health record (EHR) replacement.'],
    planningAssumptions: ['Demonstration project showing a multi-project workspace.'],
    requirements: [
      {
        id: 'req-harbor-booking',
        name: 'Online appointment booking flow',
        description: 'Patients select appointment type and available slot.',
        category: 'Deliverables',
        status: 'Confirmed',
        isCritical: true,
        evidence: [
          {
            id: 'ev-harbor-1',
            type: 'original_quote',
            quote: 'booking portal for Harbor Clinic with multiple appointment types',
            sourceLabel: 'Original client brief (verbatim)',
            recordedAt: hoursAgo(90),
            verifiedBy: 'BriefReady Demo Source Check',
          },
        ],
        updatedAt: hoursAgo(90),
      },
    ],
    sessions: [],
    decisionHistory: [],
  };

  const activity: ActivityEntry[] = [
    {
      id: 'act-1',
      projectId: novaCart.id,
      projectName: novaCart.name,
      message: 'Sample client clarification response submitted',
      detail: 'Proposed "Brand-oriented redesign" — awaiting your review.',
      timestamp: hoursAgo(2),
      type: 'clarify',
    },
    {
      id: 'act-2',
      projectId: novaCart.id,
      projectName: novaCart.name,
      message: 'Brief analyzed — ambiguities highlighted',
      detail: `${novaCart.ambiguities.length} phrases flagged with editable fork options.`,
      timestamp: hoursAgo(3),
      type: 'analyze',
    },
    {
      id: 'act-3',
      projectId: novaCart.id,
      projectName: novaCart.name,
      message: 'Verified evidence attached to content ownership',
      detail: 'Confirmed from discovery call note (demo sample).',
      timestamp: hoursAgo(20),
      type: 'confirm',
    },
    {
      id: 'act-4',
      projectId: harborClinic.id,
      projectName: harborClinic.name,
      message: 'Analyzed Harbor Clinic brief',
      detail: `${harborClinic.ambiguities.length} phrases need clarification.`,
      timestamp: hoursAgo(14),
      type: 'analyze',
    },
  ];

  return { projects: [novaCart, harborClinic], activity };
}
