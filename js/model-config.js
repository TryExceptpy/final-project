/* =====================================================================
   4Ps Technology and Society Ethics Simulator: MODEL CONFIG
   ---------------------------------------------------------------------
   This is the only file to edit when research or scoring changes.
   The engine (model-engine.js) and UI (simulator.js) read everything
   from window.MODEL and never hardcode model values.

   CONTRACT (do not rename these keys):
     Variables   V1–V6
     Options     "A" / "B"
     Indicators  INC, EVA, CAF, GRA, DPP, ADE, CSU

   RULES schema: { id, when, e, inter, c, src, b, basis? }
     id     unique string
     when   { V1: "B", V5: "A" }  all must match for the rule to fire
     e      { ADE: -5 }           effect per indicator key
     inter  false = main effect (one variable), true = interaction
     c      short caption shown in the score breakdown
     src    reference keys from REFERENCES ("key" or "key:locator")
     b      explanation / justification shown to users
     basis  optional: "documented" | "judgment" | "reasoned"

   PEOPLE outcomes use the same "when" format:
     { when: { V3: "A" }, tone: "achieved" | "reservations" | "missed", text: "..." }

   Saved as a .js file (not .json) so it also loads when the page is
   opened straight from disk (file://), where fetch() of JSON is blocked.
   ===================================================================== */

window.MODEL = {
  meta: {
    version: '0.3-draft',
    updated: '2026-12-12',
    status: 'Proposed initial weights, pending group approval'
  },

  /* ---------- Scoring settings ---------- */
  settings: {
    baseline: 50,
    min: 0,
    max: 100,
    bands: [
      { key: 'low',      label: 'Low',      min: 0,  max: 39,  desc: 'Significant concern or weakness in the indicator.' },
      { key: 'moderate', label: 'Moderate', min: 40, max: 69,  desc: 'Acceptable but improvable condition.' },
      { key: 'high',     label: 'High',     min: 70, max: 100, desc: 'Stronger or more favorable condition.' }
    ],
    weightScale: [
      { w: 5,  label: 'Small effect' },
      { w: 10, label: 'Moderate effect' }
    ],
    /* optional: worked example on the "How the Model Works" page
       (falls back to the first interaction rule if removed) */
    example: { picks: { V1: 'B', V5: 'A' }, indicator: 'ADE' }
  },

  /* ---------- Consequence indicators ---------- */
  INDS: {
    INC: { name: 'Inclusion of Vulnerable Households',
           desc: 'Whether poor, remote, elderly and digitally disadvantaged households can access program services without being unfairly excluded.' },
    EVA: { name: 'Eligibility Verification Accuracy',
           desc: 'How accurately and promptly household information is checked to determine whether beneficiaries still meet eligibility requirements.' },
    CAF: { name: 'Compliance Assessment Fairness',
           desc: 'Whether compliance with program conditions is assessed accurately and fairly, including valid circumstances that affect a household.' },
    GRA: { name: 'Grievance Responsiveness and Accessibility',
           desc: 'How accessible the grievance process is and how well complaints are received, monitored and addressed.' },
    DPP: { name: 'Data Privacy and Protection',
           desc: 'How well beneficiary information is protected through access controls, confidentiality and responsible data sharing.' },
    ADE: { name: 'Administrative Efficiency',
           desc: 'How effectively program activities are processed in terms of staff workload, processing time and administrative effort.' },
    CSU: { name: 'Computing and Operational Sustainability',
           desc: 'How efficiently the program uses technology and operational resources, including electricity, paper, equipment and travel.' }
  },

  /* ---------- Decision variables ---------- */
  VARS: {
    V1: {
      name: 'Household Information Management',
      question: 'How do households update their records?',
      src: ['dswd-opsman:Ch. 5', 'dswd-iregistro', 'wb-playbook'],
      options: {
        A: { label: 'Manual and Offline-Assisted Record Updating', basis: 'documented',
             desc: 'Updates go through forms and field personnel. Helps households with limited internet or digital skills, but takes more staff time, travel and paper.' },
        B: { label: 'Online Self-Service Record Updating', basis: 'documented',
             desc: 'Households submit updates online. Faster and less manual encoding, but harder for those without reliable internet or digital skills, and adds privacy and security concerns.' }
      }
    },
    V2: {
      name: 'Beneficiary Validation and Revalidation',
      question: 'When is a household’s eligibility reviewed?',
      src: ['ra11310:Sec. 5', 'dswd-opsman', 'wb-playbook'],
      options: {
        A: { label: 'Scheduled Periodic Revalidation', basis: 'documented',
             desc: 'Every household is reviewed on a fixed cycle. Gives everyone a regular chance to be reviewed, but changes in circumstances can wait until the next cycle.' },
        B: { label: 'Event-Triggered Eligibility Review', basis: 'proposed',
             desc: 'A review starts when a change is reported. Changes are looked at sooner, but households with limited access to reporting channels may struggle to start one.' }
      }
    },
    V3: {
      name: 'Compliance Assessment',
      question: 'How is compliance with program conditions checked?',
      src: ['dswd-opsman:Ch. 6', 'wb-sourcebook:Ch. 8'],
      options: {
        A: { label: 'Computer-Assisted Compliance Checking', basis: 'documented',
             desc: 'The system flags missing or inconsistent records for personnel to review. Reduces manual checking, but incomplete data can lead to inaccurate flags if not properly reviewed.' },
        B: { label: 'Human-Assisted Compliance Assessment', basis: 'documented',
             desc: 'Authorized personnel examine records and consider valid circumstances before deciding. Fairer, but takes more time and staff effort.' }
      }
    },
    V4: {
      name: 'Grievance Management and Accessibility',
      question: 'How do beneficiaries raise complaints?',
      src: ['dswd-opsman:Ch. 8', 'melad2024'],
      options: {
        A: { label: 'Existing 4Ps Grievance Redress System (GRS)', basis: 'documented',
             desc: 'Established channels and procedures for receiving, processing and monitoring complaints, with formal handling of beneficiary information.' },
        B: { label: 'Community-Based and Participatory Grievance Redress', basis: 'proposed',
             desc: 'Community representatives help beneficiaries raise concerns, alongside formal DSWD procedures. More accessible, but sensitive complaints risk exposure and coordination takes more time and resources.' }
      }
    },
    V5: {
      name: 'Beneficiary Data Privacy and Access Control',
      question: 'Who can access beneficiary data?',
      src: ['ra10173:Secs. 11, 20–23', 'npc2020-03', 'ra11055:Secs. 17–18'],
      options: {
        A: { label: 'Strict Role-Based Internal Data Access', basis: 'documented',
             desc: 'Access is limited to personnel by role. Protects confidentiality, but can delay legitimate requests outside a person’s assigned role.' },
        B: { label: 'Controlled Inter-Agency Data Sharing', basis: 'documented',
             desc: 'Authorized partner agencies can access data for a lawful program purpose under safeguards. Supports verification and coordination, but creates privacy risks if safeguards are not managed.' }
      }
    },
    V6: {
      name: 'Payout Channel',
      question: 'How do beneficiaries receive their cash grants?',
      src: ['dswd-opsman:Ch. 9', 'melad2020', 'cho2021'],
      options: {
        A: { label: 'Over-the-Counter Cash Payout', basis: 'documented',
             desc: 'Cash is collected in person. Accessible to those who struggle with digital financial services, but involves travel, waiting time and paper-based procedures.' },
        B: { label: 'Digital Payout', basis: 'documented',
             desc: 'Grants go to cash cards, transaction accounts or e-wallets. Convenient for those with access, but harder for those with limited connectivity, skills or accounts, and adds privacy and security risks.' }
      }
    }
  },

  /* ---------- Presets (illustrative starting points) ---------- */
  PRESETS: [
    { id: 'access-first', name: 'Access first',
      desc: 'Offline channels and human review wherever possible.',
      picks: { V1: 'A', V2: 'A', V3: 'B', V4: 'B', V5: 'A', V6: 'A' } },
    { id: 'digital-first', name: 'Digital first',
      desc: 'Online, event-driven and computer-assisted wherever possible.',
      picks: { V1: 'B', V2: 'B', V3: 'A', V4: 'A', V5: 'B', V6: 'B' } },
    { id: 'blended', name: 'Blended',
      desc: 'Digital where it saves effort, human review where fairness is at stake.',
      picks: { V1: 'A', V2: 'B', V3: 'B', V4: 'A', V5: 'A', V6: 'B' } }
  ],

  /* ---------- Rules: main effects + interactions ---------- */
  RULES: [
    /* Main effects */
    { id: 'V1-A', inter: false, when: { V1: 'A' }, e: { INC: 5, ADE: -5, CSU: -5 },
      c: 'V1-A: Manual and Offline-Assisted Record Updating', src: ['dswd-opsman:Ch. 5'], basis: 'judgment',
      b: 'Helps beneficiaries with limited internet access or digital skills, but paper-based processes and manual encoding need more staff time, travel and resources.' },
    { id: 'V1-B', inter: false, when: { V1: 'B' }, e: { INC: -5, EVA: 10, DPP: -5, ADE: 10, CSU: 5 },
      c: 'V1-B: Online Self-Service Record Updating', src: ['dswd-iregistro', 'wb-playbook'], basis: 'judgment',
      b: 'Timely electronic submission may substantially reduce manual encoding and improve the availability of updated records (EVA and ADE +10), subject to the platform’s coverage and reliability.' },
    { id: 'V2-A', inter: false, when: { V2: 'A' }, e: { INC: 5, EVA: 5, ADE: -5 },
      c: 'V2-A: Scheduled Periodic Revalidation', src: ['ra11310:Sec. 5'], basis: 'judgment',
      b: 'A regular review opportunity that accommodates households unable to report changes immediately, though changes may wait for the next cycle.' },
    { id: 'V2-B', inter: false, when: { V2: 'B' }, e: { INC: -5, EVA: 5, ADE: 5 },
      c: 'V2-B: Event-Triggered Eligibility Review', src: ['wb-playbook'], basis: 'judgment',
      b: 'Changes are reviewed sooner, but households with limited access to reporting channels may have difficulty starting a review.' },
    { id: 'V3-A', inter: false, when: { V3: 'A' }, e: { INC: -5, CAF: -5, ADE: 10, CSU: 5 },
      c: 'V3-A: Computer-Assisted Compliance Checking', src: ['dswd-opsman:Ch. 6', 'wb-sourcebook:Ch. 8'], basis: 'judgment',
      b: 'Automated checks can reduce repetitive checking (ADE +10), provided the system is properly configured and personnel verify results. Incomplete data may cause inaccurate flags.' },
    { id: 'V3-B', inter: false, when: { V3: 'B' }, e: { INC: 5, CAF: 10, ADE: -10, CSU: -5 },
      c: 'V3-B: Human-Assisted Compliance Assessment', src: ['dswd-opsman:Ch. 6'], basis: 'judgment',
      b: 'Personnel can review records and consider valid circumstances, which may help avoid unfair assessments (CAF +10), at a cost in time and staff effort.' },
    { id: 'V4-A', inter: false, when: { V4: 'A' }, e: { GRA: 10, ADE: 5 },
      c: 'V4-A: Existing 4Ps Grievance Redress System', src: ['dswd-opsman:Ch. 8', 'melad2024'], basis: 'judgment',
      b: 'The GRS already has established reporting and case-handling procedures, making grievance accessibility and responsiveness a central function (GRA +10).' },
    { id: 'V4-B', inter: false, when: { V4: 'B' }, e: { INC: 5, GRA: 5, DPP: -5, ADE: -5, CSU: -5 },
      c: 'V4-B: Community-Based and Participatory Grievance Redress', src: ['melad2024'], basis: 'judgment',
      b: 'Community representatives can make reporting more accessible, but sensitive complaints may be exposed if confidentiality is not maintained, and coordination takes time and resources.' },
    { id: 'V5-A', inter: false, when: { V5: 'A' }, e: { DPP: 10, ADE: -5 },
      c: 'V5-A: Strict Role-Based Internal Data Access', src: ['ra10173:Sec. 20', 'npc2020-03'], basis: 'reasoned',
      b: 'Restricting access to authorized personnel directly supports confidentiality (DPP +10). The ADE −5 assumes extra authorization steps may slow legitimate requests.' },
    { id: 'V5-B', inter: false, when: { V5: 'B' }, e: { EVA: 5, GRA: 5, DPP: -5, ADE: 5 },
      c: 'V5-B: Controlled Inter-Agency Data Sharing', src: ['ra10173:Sec. 11', 'ra11055:Secs. 17–18'], basis: 'judgment',
      b: 'Purpose-specific sharing with authorized agencies supports verification and coordination, but widens who handles beneficiary data.' },
    { id: 'V6-A', inter: false, when: { V6: 'A' }, e: { INC: 5, DPP: 5, ADE: -5, CSU: -5 },
      c: 'V6-A: Over-the-Counter Cash Payout', src: ['dswd-opsman:Ch. 9', 'melad2020'], basis: 'judgment',
      b: 'Remains accessible to beneficiaries who struggle with digital financial services, but involves travel, waiting time and paper-based procedures.' },
    { id: 'V6-B', inter: false, when: { V6: 'B' }, e: { INC: -5, DPP: -5, ADE: 5, CSU: 5 },
      c: 'V6-B: Digital Payout', src: ['cho2021'], basis: 'judgment',
      b: 'Reduces manual processing and is convenient for those with suitable digital financial services, but adds access barriers and data privacy and security risks.' },

    /* Interactions */
    { id: 'I1a', inter: true, when: { V1: 'B', V2: 'B' }, e: { EVA: 5 },
      c: 'I1: V1-B + V2-B', src: [], basis: 'reasoned',
      b: 'Online updating with event-triggered review gets updated household information in sooner, supporting more accurate eligibility verification.' },
    { id: 'I1b', inter: true, when: { V1: 'A', V2: 'B' }, e: { EVA: -5 },
      c: 'I1: V1-A + V2-B', src: [], basis: 'reasoned',
      b: 'Manual updating with event-triggered review adds reporting and encoding steps, which can delay updated information.' },
    { id: 'I2a', inter: true, when: { V1: 'B', V5: 'A' }, e: { ADE: -5 },
      c: 'I2: V1-B + V5-A', src: [], basis: 'reasoned',
      b: 'Online updating with strict role-based access may need extra authorization before personnel can process submitted information.' },
    { id: 'I2b', inter: true, when: { V1: 'B', V5: 'B' }, e: { DPP: -5 },
      c: 'I2: V1-B + V5-B', src: [], basis: 'reasoned',
      b: 'Online updating with inter-agency sharing exposes information to more authorized parties, raising the need for careful privacy safeguards.' },
    { id: 'I3a', inter: true, when: { V2: 'B', V3: 'A' }, e: { CAF: -5 },
      c: 'I3: V2-B + V3-A', src: [], basis: 'reasoned',
      b: 'Event-triggered review with computer-assisted checking risks unfair assessments if incomplete or inconsistent records are flagged without enough human verification.' },
    { id: 'I3b', inter: true, when: { V2: 'B', V3: 'B' }, e: { CAF: 5 },
      c: 'I3: V2-B + V3-B', src: [], basis: 'reasoned',
      b: 'Event-triggered review with human-assisted assessment lets personnel examine changes and consider circumstances before deciding.' },
    { id: 'I4', inter: true, when: { V3: 'A', V4: 'B' }, e: { CAF: 5 },
      c: 'I4: V3-A + V4-B', src: [], basis: 'reasoned',
      b: 'Community-based grievance redress gives beneficiaries another way to raise concerns about incorrect computer-flagged compliance records, when concerns are properly referred and reviewed. Community representatives do not change official compliance decisions.' },
    { id: 'I5', inter: true, when: { V4: 'B', V5: 'B' }, e: { DPP: -5 },
      c: 'I5: V4-B + V5-B', src: [], basis: 'reasoned',
      b: 'Community-based grievance redress with inter-agency sharing increases the number of people and organizations handling complaint information.' }
  ],

  /* ---------- Household profiles ---------- */
  PEOPLE: [
    { id: 'lola-remedios', name: 'Lola Remedios',
      situation: 'Elderly beneficiary in a rural area without a smartphone', issue: 'Digital access barriers',
      outcomes: [
        { when: { V1: 'A' }, tone: 'achieved', text: 'Lola updates her records through a field worker or at the municipal office, eliminating the need to own a phone.' },
        { when: { V1: 'B' }, tone: 'missed', text: 'Updates must be completed online. Without a smartphone, Lola would have to rely on relatives or the barangay to submit the required changes for her.' },
        { when: { V6: 'A' }, tone: 'achieved', text: 'She collects her ayuda in person even though the trip to the payout site costs her time and fare.' },
        { when: { V6: 'B' }, tone: 'missed', text: 'Lola\u2019s ayuda goes to a card or account she has trouble using, resulting in the need to rely on someone to withdraw it.' }
      ] },
    { id: 'aling-nena', name: 'Aling Nena’s family',
      situation: 'Child temporarily absent from school due to illness', issue: 'Fairness in compliance assessment',
      outcomes: [
        { when: { V3: 'A' }, tone: 'missed', text: 'The 4Ps verification system flags missed school days and categorizes them as non-compliance. Unless a staff member reviews the record, the illness may not be considered.' },
        { when: { V3: 'B' }, tone: 'achieved', text: 'A staff member checks the attendance records, sees the medical reason, and treats the absence as valid and justified.' },
        { when: { V3: 'A', V4: 'B' }, tone: 'reservations', text: 'A community representative helps the family flag the error so it can be reviewed.' }
      ] },
    { id: 'mang-jun', name: 'Mang Jun’s household',
      situation: 'Household member loses employment', issue: 'Delayed updating of household circumstances',
      outcomes: [
        { when: { V1: 'A' }, tone: 'reservations', text: 'Mang Jun reports his job loss through a form or to a field worker, but the change waits for manual encoding before the updated record appears.' },
        { when: { V1: 'B' }, tone: 'achieved', text: 'He submits the change through the portal, so the household record reflects the lost income sooner.' }
      ] },
    { id: 'santos', name: 'The Santos household',
      situation: 'Household income improves', issue: 'Delayed eligibility review',
      outcomes: [
        { when: { V2: 'A' }, tone: 'reservations', text: 'Assistance will not be reviewed until the next scheduled revalidation, so it may continue for a period of time after the household no longer qualifies.' },
        { when: { V2: 'B' }, tone: 'achieved', text: 'The reported income change will trigger a review, and so the household\u2019s eligibility will be updated promptly, subject to the change being reported.' }
      ] },
    { id: 'carla', name: 'Carla',
      situation: 'Reports a missing payment and a sensitive family concern', issue: 'Grievance accessibility and confidentiality',
      outcomes: [
        { when: { V4: 'A' }, tone: 'achieved', text: 'Carla files through the GRS. A DSWD staff member then records, tracks, and handles the complaint confidentially.' },
        { when: { V4: 'B' }, tone: 'reservations', text: 'A community representative helps her get the complaint through quickly, but her family\u2019s concerns may be known to others unless confidentiality is maintained.' },
        { when: { V5: 'A' }, tone: 'achieved', text: 'Only the DSWD staff member assigned to her case can see her records.' },
        { when: { V5: 'B' }, tone: 'reservations', text: 'Partner agencies can access her information for program purposes, which can help with resolving the missing payment, but other parties will also have access to her data.' }
      ] },
    { id: 'jessa', name: 'Jessa',
      situation: 'Has a smartphone and an e-wallet', issue: 'Digital payout accessibility and convenience',
      outcomes: [
        { when: { V6: 'A' }, tone: 'reservations', text: 'Jessa still needs to line up at an over-the-counter payout site and spend time and money to collect even though she has a phone and an e-wallet.' },
        { when: { V6: 'B' }, tone: 'achieved', text: 'Her ayuda arrives through a digital payout channel, saving her time and travel fare.' }
      ] }
  ],

  /* ---------- References ----------
     Short forms from the group's working list. Replace each "cite" with the
     full, verified bibliography entry before finalizing. */
  REFERENCES: {
    'dswd-opsman':    { cite: 'DSWD (2021/2022). 4Ps Operations Manual.' },
    'dswd-iregistro': { cite: 'DSWD (2024). i-Registro introduction; DSWD i-Registro FAQs.' },
    'wb-playbook':    { cite: 'World Bank (2024). Playbook on Digital Social Protection Delivery Systems.' },
    'wb-sourcebook':  { cite: 'World Bank (2020). Sourcebook on the Foundations of Social Protection Delivery Systems.' },
    'ra11310':        { cite: 'Republic Act No. 11310 (2019).' },
    'ra10173':        { cite: 'Republic Act No. 10173 (Data Privacy Act of 2012).' },
    'ra11055':        { cite: 'Republic Act No. 11055.' },
    'npc2020-03':     { cite: 'National Privacy Commission. NPC Circular No. 2020-03.' },
    'melad2024':      { cite: 'Melad (2024). Analyzing Grievance Trends and Responsiveness in the 4Ps.' },
    'melad2020':      { cite: 'Melad et al. (2020). Giving Cash to the Poor.' },
    'cho2021':        { cite: 'Cho et al. (2021). World Bank research on digital financial payments in the Philippines.' }
  }
};
