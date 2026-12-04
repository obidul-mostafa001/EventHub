import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db, pool } from './index.ts';
import {
  categories,
  events,
  notifications,
  organizerRequests,
  platformSettings,
  registrationHistory,
  registrations,
  savedEvents,
  users,
  venues,
} from './schema.ts';
import {
  buildQrPayload,
  deriveQrToken,
  generateOpaqueToken,
  generatePassCode,
  hashPassword,
  sha256Hex,
} from '../server/utils/crypto.ts';
import { STITCH_IMAGES } from '../data/seed.ts';

async function runSeed() {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--allow-prod')) {
    throw new Error('Refusing to run development seed in production environment.');
  }

  console.log('Seeding EventHub PostgreSQL database (idempotent)...');

  const demoPassword = process.env.SEED_DEMO_PASSWORD || 'CampusPass#2026';
  const passwordHash = await hashPassword(demoPassword);

  // 1. Platform Settings
  const existingSettings = await db.select().from(platformSettings).limit(1);
  if (existingSettings.length === 0) {
    await db.insert(platformSettings).values({
      platformName: 'EventHub',
      defaultTimezone: 'Asia/Dhaka',
      requireAdminApproval: true,
      allow24hCancellation: true,
      cancellationPolicy:
        'Participants may cancel active bookings up to 24 hours prior to event start.',
      autoGenerateQrPasses: true,
    });
  }

  // 2. Categories
  const categoryDefs = [
    {
      name: 'Technology Conference',
      slug: 'technology-conference',
      description: 'Systems architecture, cloud engineering, and keynote symposia.',
      icon: 'terminal',
    },
    {
      name: 'AI & Machine Learning',
      slug: 'ai-machine-learning',
      description: 'Applied ML workshops, retrieval pipelines, and inference labs.',
      icon: 'psychology',
    },
    {
      name: 'Programming Competition',
      slug: 'programming-competition',
      description: '24-hour hackathons and algorithmic coding sprints.',
      icon: 'code',
    },
    {
      name: 'Entrepreneurship',
      slug: 'entrepreneurship',
      description: 'Student venture pitches, founders mixers, and incubator talks.',
      icon: 'rocket_launch',
    },
    {
      name: 'Science Exhibition',
      slug: 'science-exhibition',
      description: 'Robotics, embedded hardware, and departmental research showcases.',
      icon: 'science',
    },
    {
      name: 'Career Development',
      slug: 'career-development',
      description: 'Engineering career fairs, recruiting clinics, and alumni panels.',
      icon: 'work',
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoryDefs) {
    const existing = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, cat.slug))
      .limit(1);
    if (existing.length > 0) {
      categoryMap.set(cat.name, existing[0].id);
    } else {
      const [inserted] = await db.insert(categories).values(cat).returning();
      categoryMap.set(cat.name, inserted.id);
    }
  }

  // 3. Users (Sample Organizers & Participants only — Superusers provisioned via CLI)
  const sampleUsers = [
    {
      fullName: 'Tariq Al-Mansoor',
      email: 'tariq.mansoor@university.edu',
      mobile: '+1 (555) 234-8910',
      department: 'Computer Science',
      batch: '2026',
      role: 'PARTICIPANT' as const,
      clubName: null,
      bio: 'Senior CS undergraduate exploring distributed systems and applied ML.',
    },
    {
      fullName: 'Ayesha Siddiqui',
      email: 'ayesha.s@university.edu',
      mobile: '+1 (555) 234-8921',
      department: 'Data Science & AI',
      batch: '2026',
      role: 'PARTICIPANT' as const,
      clubName: null,
      bio: 'Data science student and workshop regular.',
    },
    {
      fullName: 'Zainab Farooq',
      email: 'zainab.f@university.edu',
      mobile: '+1 (555) 234-8932',
      department: 'Electrical Engineering',
      batch: '2026',
      role: 'PARTICIPANT' as const,
      clubName: 'IEEE Hardware Chapter',
      bio: 'Hardware prototyping lead applying for organizer privileges.',
    },
    {
      fullName: 'Omar Khalid',
      email: 'omar.k@university.edu',
      mobile: '+1 (555) 310-4401',
      department: 'Computer Science',
      batch: '2025',
      role: 'ORGANIZER' as const,
      clubName: 'Computer Science Society',
      bio: 'Verified student organization hosting technical summits, weekly coding labs, and annual hackathons.',
    },
    {
      fullName: 'Sara Mansour',
      email: 'sara.m@university.edu',
      mobile: '+1 (555) 310-4402',
      department: 'Business Administration',
      batch: '2025',
      role: 'ORGANIZER' as const,
      clubName: 'Campus Venture Guild',
      bio: 'Student entrepreneurship society connecting technical founders with campus incubators and mentors.',
    },
    {
      fullName: 'Bilal Ahmed',
      email: 'bilal.ahmed@university.edu',
      mobile: '+1 (555) 310-4403',
      department: 'Software Engineering',
      batch: '2027',
      role: 'ORGANIZER' as const,
      clubName: 'Cyber Defense Club',
      bio: 'Campus security engineering group running capture-the-flag labs and cloud hardening clinics.',
    },
  ];

  const userMap = new Map<string, string>();
  for (const u of sampleUsers) {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, u.email))
      .limit(1);
    if (existing.length > 0) {
      userMap.set(u.email, existing[0].id);
    } else {
      const [inserted] = await db
        .insert(users)
        .values({
          ...u,
          passwordHash,
          accountStatus: 'ACTIVE',
          emailVerified: true,
        })
        .returning();
      userMap.set(u.email, inserted.id);
    }
  }

  const omarId = userMap.get('omar.k@university.edu')!;
  const saraId = userMap.get('sara.m@university.edu')!;
  const bilalId = userMap.get('bilal.ahmed@university.edu')!;
  const tariqId = userMap.get('tariq.mansoor@university.edu')!;
  const zainabId = userMap.get('zainab.f@university.edu')!;

  // 4. Organizer Request sample
  const existingReqs = await db
    .select()
    .from(organizerRequests)
    .where(eq(organizerRequests.userId, zainabId))
    .limit(1);
  if (existingReqs.length === 0) {
    await db.insert(organizerRequests).values({
      userId: zainabId,
      clubName: 'IEEE Hardware Chapter',
      reason: 'Hosting IEEE Hardware Workshop Series & Robotics Lab Demos',
      status: 'PENDING',
    });
  }

  // 5. Venues
  const venueDefs = [
    {
      name: 'Grand Innovation Hall',
      location: 'Engineering Block A, Level 2',
      zone: 'Engineering Block A',
      capacity: 450,
      description:
        'Engineering Block A, Level 2 · Flagship tiered auditorium equipped with 4K laser projection, dual wireless mics, and livestream booth.',
      features: ['450 seats', '4K AV Suite', 'Wheelchair Access'],
      image: STITCH_IMAGES.venueInnovationHall,
      status: 'ACTIVE' as const,
      createdBy: omarId,
    },
    {
      name: 'Engineering Atrium & Center',
      location: 'Central Campus',
      zone: 'Central Campus',
      capacity: 250,
      description:
        'Central Campus · Open modular hall with high-density power drops, gigabit Wi-Fi, and exhibition booths for hackathons and science expos.',
      features: ['250 seats', 'Hackathon Power', 'Modular Booths'],
      image: STITCH_IMAGES.venueEngineeringAtrium,
      status: 'ACTIVE' as const,
      createdBy: omarId,
    },
    {
      name: 'Business Auditorium B',
      location: 'Business Wing, Floor 1',
      zone: 'Business Wing',
      capacity: 180,
      description:
        'Business Wing, Floor 1 · Acoustic seminar theater ideal for startup pitch nights, executive panels, and career talks.',
      features: ['180 seats', 'Podium Audio', 'Recording Rig'],
      image: STITCH_IMAGES.venueBusinessAuditorium,
      status: 'ACTIVE' as const,
      createdBy: saraId,
    },
    {
      name: 'Engineering Lab 204',
      location: 'Engineering Block A',
      zone: 'Engineering Block A',
      capacity: 120,
      description:
        'Engineering Block A · Hands-on computing studio with dual-monitor workstations and collaborative lab tables.',
      features: ['120 seats', 'Workstations', 'Whiteboards'],
      image: STITCH_IMAGES.venueEngineeringLab,
      status: 'ACTIVE' as const,
      createdBy: omarId,
    },
  ];

  const venueMap = new Map<string, string>();
  for (const v of venueDefs) {
    const existing = await db.select().from(venues).where(eq(venues.name, v.name)).limit(1);
    if (existing.length > 0) {
      venueMap.set(v.name, existing[0].id);
    } else {
      const [inserted] = await db.insert(venues).values(v).returning();
      venueMap.set(v.name, inserted.id);
    }
  }

  // 6. Events (future-dated relative to Dec 2026+ so bookings and cancellations work smoothly)
  const dayOffset = (days: number, hour: number, minute = 0) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(hour, minute, 0, 0);
    return d;
  };

  const eventDefs = [
    {
      slug: 'annual-campus-tech-systems-summit',
      title: 'Annual Campus Tech & Systems Summit',
      shortDescription:
        'Full-day symposium covering distributed systems, cloud architecture, and research keynotes.',
      fullDescription:
        'A full-day technical symposium connecting computer science students, academic researchers, and enterprise systems engineers for keynotes, architecture deep dives, and live Q&A sessions.',
      categoryId: categoryMap.get('Technology Conference')!,
      organizerId: omarId,
      venueId: venueMap.get('Grand Innovation Hall')!,
      coverImage: STITCH_IMAGES.heroTechConference,
      startAt: dayOffset(10, 9, 30),
      endAt: dayOffset(10, 17, 0),
      registrationDeadline: dayOffset(9, 23, 59),
      capacity: 450,
      isFree: true,
      status: 'PUBLISHED' as const,
      isFeatured: true,
      agenda: [
        {
          time: '09:30 AM – 10:15 AM',
          title: 'Opening Keynote: Designing Resilient Distributed Systems',
          speaker: 'Dr. Tariq Al-Sayed · Principal Systems Architect',
        },
        {
          time: '10:30 AM – 12:15 PM',
          title: 'Technical Track: Retrieval Pipelines & Edge Inference',
          speaker: 'Engineering Lab Panel · Live Benchmarks',
        },
        {
          time: '02:00 PM – 04:30 PM',
          title: 'Enterprise Architecture Reviews & Networking',
          speaker: 'Engineering Atrium Booths & Student Project Demos',
        },
      ],
    },
    {
      slug: 'applied-llm-systems-workshop',
      title: 'Applied LLM Systems Workshop',
      shortDescription:
        'Hands-on engineering lab covering retrieval pipelines, prompt evaluation, and deployment.',
      fullDescription:
        'Interactive three-hour workstation lab focused on structured retrieval-augmented generation, evaluation harnesses, latency profiling, and deterministic tool invocation.',
      categoryId: categoryMap.get('AI & Machine Learning')!,
      organizerId: omarId,
      venueId: venueMap.get('Engineering Lab 204')!,
      coverImage: STITCH_IMAGES.eventAiWorkshop,
      startAt: dayOffset(5, 14, 0),
      endAt: dayOffset(5, 17, 0),
      registrationDeadline: dayOffset(4, 23, 59),
      capacity: 120,
      isFree: true,
      status: 'PUBLISHED' as const,
      isFeatured: false,
      agenda: [
        {
          time: '02:00 PM – 02:45 PM',
          title: 'Vector Indexing & Chunking Benchmarks',
          speaker: 'Nadia Karim · ML Systems Lead',
        },
        {
          time: '03:00 PM – 05:00 PM',
          title: 'Hands-on Lab: Building an Evaluation Harness',
          speaker: 'Computer Science Society Lab Mentors',
        },
      ],
    },
    {
      slug: 'campus-codesprint-2026',
      title: 'Campus CodeSprint 2026',
      shortDescription:
        '24-hour algorithmic and full-stack build challenge with enterprise engineering mentors.',
      fullDescription:
        'Fast-paced university coding sprint bringing together teams of up to four students to ship working prototypes across developer tooling, campus utilities, and climate tech.',
      categoryId: categoryMap.get('Programming Competition')!,
      organizerId: omarId,
      venueId: venueMap.get('Engineering Atrium & Center')!,
      coverImage: STITCH_IMAGES.eventHackathon,
      startAt: dayOffset(6, 9, 0),
      endAt: dayOffset(6, 21, 0),
      registrationDeadline: dayOffset(5, 23, 59),
      capacity: 200,
      isFree: true,
      status: 'PUBLISHED' as const,
      isFeatured: false,
      agenda: [
        {
          time: '09:00 AM – 10:00 AM',
          title: 'Team Check-In & Problem Statement Briefing',
          speaker: 'Omar Khalid · Event Lead',
        },
        {
          time: '07:00 PM – 09:00 PM',
          title: 'Live Prototype Demos & Awards',
          speaker: 'Faculty & Industry Jury',
        },
      ],
    },
    {
      slug: 'founders-venture-pitch-night',
      title: 'Founders & Venture Pitch Night',
      shortDescription:
        'Student-led startups present live demos to campus incubators and regional venture partners.',
      fullDescription:
        'Eight selected campus founding teams pitch live product demos and unit economics to university incubator directors and regional seed-stage investors.',
      categoryId: categoryMap.get('Entrepreneurship')!,
      organizerId: saraId,
      venueId: venueMap.get('Business Auditorium B')!,
      coverImage: STITCH_IMAGES.eventEntrepreneurship,
      startAt: dayOffset(14, 18, 0),
      endAt: dayOffset(14, 20, 30),
      registrationDeadline: dayOffset(13, 23, 59),
      capacity: 180,
      isFree: true,
      status: 'PUBLISHED' as const,
      isFeatured: false,
      agenda: [
        {
          time: '06:00 PM – 07:45 PM',
          title: 'Live Startup Pitches & Jury Q&A',
          speaker: '8 Student Founding Teams',
        },
      ],
    },
    {
      slug: 'robotics-applied-science-expo',
      title: 'Robotics & Applied Science Expo',
      shortDescription:
        'Departmental hardware prototypes, autonomous drones, and renewable energy research booths.',
      fullDescription:
        'Explore 24 live hardware demonstrations built by undergraduate and graduate robotics teams, from autonomous rovers to low-power sensor arrays.',
      categoryId: categoryMap.get('Science Exhibition')!,
      organizerId: omarId,
      venueId: venueMap.get('Engineering Atrium & Center')!,
      coverImage: STITCH_IMAGES.eventScienceExpo,
      startAt: dayOffset(18, 11, 0),
      endAt: dayOffset(18, 16, 0),
      registrationDeadline: dayOffset(17, 23, 59),
      capacity: 250,
      isFree: true,
      status: 'PUBLISHED' as const,
      isFeatured: false,
      agenda: [
        {
          time: '11:00 AM – 04:00 PM',
          title: 'Open Floor Hardware Exhibitions & Trials',
          speaker: 'Departmental Research Teams',
        },
      ],
    },
    {
      slug: 'enterprise-engineering-career-fair',
      title: 'Enterprise Engineering Career Fair',
      shortDescription:
        'Meet technical recruiters and hiring managers from 28 partner software and hardware firms.',
      fullDescription:
        'Bring your resume and portfolio for same-day technical screenings, internship interviews, and engineering team Q&A with 28 recruiting partners.',
      categoryId: categoryMap.get('Career Development')!,
      organizerId: saraId,
      venueId: venueMap.get('Grand Innovation Hall')!,
      coverImage: STITCH_IMAGES.eventCareerFair,
      startAt: dayOffset(22, 10, 0),
      endAt: dayOffset(22, 16, 0),
      registrationDeadline: dayOffset(21, 23, 59),
      capacity: 400,
      isFree: true,
      status: 'PUBLISHED' as const,
      isFeatured: false,
      agenda: [
        {
          time: '10:00 AM – 04:00 PM',
          title: 'Recruiting Booths & Technical Screenings',
          speaker: '28 Partner Engineering Teams',
        },
      ],
    },
    {
      slug: 'embedded-systems-iot-showcase',
      title: 'Embedded Systems & IoT Showcase',
      shortDescription:
        'Student embedded hardware prototypes, RISC-V boards, and low-power wireless telemetry demos.',
      fullDescription:
        'Student showcase highlighting custom PCB designs, embedded firmware demos, and smart-campus sensor nodes awaiting final admin approval.',
      categoryId: categoryMap.get('Science Exhibition')!,
      organizerId: omarId,
      venueId: venueMap.get('Engineering Atrium & Center')!,
      coverImage: STITCH_IMAGES.eventScienceExpo,
      startAt: dayOffset(25, 13, 0),
      endAt: dayOffset(25, 17, 0),
      registrationDeadline: dayOffset(24, 23, 59),
      capacity: 160,
      isFree: true,
      status: 'PENDING_APPROVAL' as const,
      isFeatured: false,
      agenda: [
        {
          time: '01:00 PM – 05:00 PM',
          title: 'Embedded Hardware Walkthroughs',
          speaker: 'Omar Khalid & IEEE Mentors',
        },
      ],
    },
    {
      slug: 'cloud-security-devops-bootcamp',
      title: 'Cloud Security & DevOps Bootcamp',
      shortDescription:
        'Zero-trust infrastructure, container hardening, and automated security auditing lab.',
      fullDescription:
        'Practical bootcamp walking through IAM least-privilege policies, CI/CD artifact signing, and live incident response tabletop drills.',
      categoryId: categoryMap.get('Technology Conference')!,
      organizerId: bilalId,
      venueId: venueMap.get('Grand Innovation Hall')!,
      coverImage: STITCH_IMAGES.heroTechConference,
      startAt: dayOffset(28, 10, 0),
      endAt: dayOffset(28, 15, 0),
      registrationDeadline: dayOffset(27, 23, 59),
      capacity: 220,
      isFree: true,
      status: 'PENDING_APPROVAL' as const,
      isFeatured: false,
      agenda: [
        {
          time: '10:00 AM – 03:00 PM',
          title: 'Cloud IAM & Container Security Lab',
          speaker: 'Cyber Defense Club Leads',
        },
      ],
    },
  ];

  const eventMap = new Map<string, string>();
  for (const ev of eventDefs) {
    const existing = await db.select().from(events).where(eq(events.slug, ev.slug)).limit(1);
    if (existing.length > 0) {
      eventMap.set(ev.slug, existing[0].id);
    } else {
      const [inserted] = await db.insert(events).values(ev).returning();
      eventMap.set(ev.slug, inserted.id);
    }
  }

  // 7. Sample Booking + Saved Event + Notification for Tariq
  const summitId = eventMap.get('annual-campus-tech-systems-summit')!;
  const codesprintId = eventMap.get('campus-codesprint-2026')!;

  const existingBookings = await db
    .select()
    .from(registrations)
    .where(eq(registrations.userId, tariqId))
    .limit(1);

  if (existingBookings.length === 0) {
    const passCode = generatePassCode();
    const qrSalt = generateOpaqueToken(12);
    const [reg] = await db
      .insert(registrations)
      .values({
        eventId: summitId,
        userId: tariqId,
        passCode,
        qrSalt,
        qrTokenHash: sha256Hex(generateOpaqueToken(16)),
        status: 'ACTIVE',
      })
      .returning();

    const rawToken = deriveQrToken(reg.id, passCode, qrSalt);
    await db
      .update(registrations)
      .set({ qrTokenHash: sha256Hex(rawToken) })
      .where(eq(registrations.id, reg.id));

    await db.insert(registrationHistory).values({
      registrationId: reg.id,
      previousStatus: null,
      newStatus: 'ACTIVE',
      changedBy: tariqId,
      reason: 'Seeded participant registration',
    });

    await db
      .insert(savedEvents)
      .values({ userId: tariqId, eventId: codesprintId })
      .onConflictDoNothing();

    await db.insert(notifications).values({
      userId: tariqId,
      title: 'Registration confirmed',
      message: `Your pass ${passCode} is ready for Annual Campus Tech & Systems Summit.`,
      type: 'BOOKING',
      relatedEventId: summitId,
    });

    console.log(`Seeded sample QR pass for ${tariqId}: ${buildQrPayload(passCode, rawToken)}`);
  }

  console.log('Seed completed cleanly.');
  await pool.end();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
