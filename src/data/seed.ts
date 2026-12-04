import type {
  AuditLogEntry,
  BookingRecord,
  CampusEvent,
  CampusVenue,
  NotificationItem,
  OrganizerRequest,
  ParticipantRow,
  PlatformSettings,
  PlatformUser,
  UserProfile,
} from '../types';

export const STITCH_IMAGES = {
  heroTechConference:
    'https://lh3.googleusercontent.com/aida/ALJJyrBx-6YYBySMk_lp7pqK8zuKUOOt-sFMU6nL1EyHggyggo_OB0h3Xt3CHIXrk8oc7R0vAwwPfkuhYWPLZmCZJ2xteF6GIMPkVbZPJl_u_lS5LMy7MeUKZLXa9wsjM_CuWcRwz27lQaSq4J5H1lsw2U5gYX_0o-WB5mple1Aw_35uOMiwp6igBua2EjBrmgxVrLG-O5vMrgPp8RJ6kavUReE0y_IXw8CssfX9tx-GzKE2SBNV3BBqd_gcfbzN5NB8',
  eventAiWorkshop:
    'https://lh3.googleusercontent.com/aida/ALJJyrAos8fAouKqWwmUH9DvtUgdy_XRMnLrhXSXkldz_6g8fQ480Z7FzGUp7XrBxNRTkdkfx7vyQ5R4Yb4IAszITlQtY4nP5PRLkPvc41fGww66CJA2rjbtl3dzL0cmNv2XHhQanLeqMlkQGugjvJaW3XY4qHGPw0g3KdO0hGAJ2JylnfDLurIE7F2TXiBgxkOGEaWQEdy587xKAUpQiBMAvYB9Ht8htQ0rk44YnjtTNuBl2xhfa8HUxEQMF1R3',
  eventHackathon:
    'https://lh3.googleusercontent.com/aida/ALJJyrDwowi56vwxFZPiWxv6Wm-k2Ln2pbsdTtbdzD2jj_8axBiwL0mlq6V2EJ0-F03GDxjCYB3XBSXwV2_WsJWLWdkRv514mGtDkB2WlDjm6n8yHAoEe3w2rY28lzManK5xZABenYOYWUd8EsrRkhNyYyWU9NLw4k5JzntW4SvDcOqjiFpkL_-fxhRSdrZm4Na02UWTBdQ0RjIBn2D_ARQrkZuNbgmhqygWX3dmS1Fg-6t_H9aJwgRHIqyfBw',
  eventEntrepreneurship:
    'https://lh3.googleusercontent.com/aida/ALJJyrCZhASy1vELSaOYDyRLCodDRI3UNRYB6sQ4SwAKjq9sB8iaPYnul9dTbmQM8m5gB-skGRMtpG7MS8pYywqt8UFDKnF_RUkEH49yAD54nP-9RdCD9eITupxvhVczL7tgSI-LSVQtLYnN9cJg-s9DMXdnrerEtJXdzHkrh2h30x3wT-9kc7C5k0yfN1IpRh48pX3tepPQlJdUg2eNMRG0_A6I9cHurSccdIM0CHzPyykm9OBW7enUbLD5SQ8KANFm6YA',
  eventScienceExpo:
    'https://lh3.googleusercontent.com/aida/ALJJyrDdp3eVHGW-AgANTdgFagrR67VsJ7rebbAlkpnbE3CMiibfBJgy6QXbyQh4rQRV41cRmWEvAbNVeYzdu5OhPY2DvQIYVezgqfpv6DPvwoJ0PJlA7CuEB-aPLTwtxunSZBFSp8r8ZeBxqOD1Mk1ibo2Umud14fBnfSgdQuV0CGQ49pvuI2kJSLsBAjIyYg0sUMf8KwOumBBmPsWZi2QtWU8-cPWAzszG_OJPn5dwruuIezsIwLwo31GwVTzupA',
  eventCareerFair:
    'https://lh3.googleusercontent.com/aida/ALJJyrDJD-BZpu1Uybl1z45I7Wak8SrI_sxt6s1hr9kKfeJaH8VpYGdIZ8j6iuOrrZSmO_mNAW0V5DScjFvMhH1L2JdHBI6UkBp0XxKKpCCHGKnOUgfSZBGukpEnt3mvM-EjfbMDjxNtw4ScGb6pGG2xL6ZbhC79QhM63lW919tqFYGfMlFrnMGzMsEtIsaMNphB88DmjNHJzTmYaxRi5gLEZLLe-74LU12AWjxF9mNSvsX05WMyEu8nEEUfBes',
  venueInnovationHall:
    'https://lh3.googleusercontent.com/aida/ALJJyrBYJESMjg98f9M3uNwZmeKPjUn72htIPtz9TUbYBIEcPUwvPKyQHcKnLsH1T3L9nDdOHVIrmBSGfQAoWIcWmnSfo3BWRbhuyHcJoIGrcCQA4sGbxrq1uk5Sj2MetwvChKWR0DmRXlBhZSG_vdDIodCYh-bqWJRLQwczh6KtelefNhzb40CNexxMfAHXPR8WggZFO2z6T3iS0HeCU2osJiI_GDXS85HptiDrEngp0E7eh8_IxZmtJJfaYC5NBZEKDg',
  venueEngineeringAtrium:
    'https://lh3.googleusercontent.com/aida/ALJJyrB8jO8C771UGk4MTTM-xQz3ZzxBeIvYlzfrIuttwI_Pr13TmARZddp4SXjrzNNFAnXcTl7vzRn_tuHO8rmRhL7xorIAzeNUElQGnpQuL53RGSFUrMdZ-UkOAiW8X05K4C2I4hJWkAJ7piGxDfvG5EL-2clMgxN5QYiXvl0tLNkyVKNecmF6HXxVq8pG3IYrxXgkT4eqSRlq4Tyiz_l_7WaJOzM29qZc3e4YRXct1hKrT4w_-GxoeDVsa6h8BoRhT7YO',
  venueBusinessAuditorium:
    'https://lh3.googleusercontent.com/aida/ALJJyrD_jzp7nyj3nd0zZ9jtiTRXa6j1NM7A66rz7dlRrphljDW-YtN8wkWsPp5l8lSeT4Ag5oh11f0gCkti4j0njDyQuImgkfqmdUNYt-ksjGTcJzSLJkeySOjLbU_kf2764yDBWhgNy_4uGsfzRV6qChPVbjjzscd_Ahq2AQXZFyPNGX2mOoO6CqmbB_t9f0B9uF4Pu7sf4heSfl64LGKdq0F8zeGjxWyHun0bSXmRmWqTexPSWNOV5rL9lv7RHGF5qbl1WA',
  venueEngineeringLab:
    'https://lh3.googleusercontent.com/aida/ALJJyrCSCjXcruJkVPbqFxdnCsZuZ_FurGR90UaiL2WZvfZdTeILnrMH0n8tc0fAYPv8-bvlLad9aQlAm4Y-VFG6HgcVigFzMub_vWyxnNdU3IKJuXkUlFpe-qCgDGYd2ZoHcK97E7cqEAwmi-_OLBb6ZWxk0MU1dUHRhV6srnuxeJCW07W1TYfMUC03L0yQ3BS76Sl3s7grLc1UmlzXkIz4lSed9z9lRtt93_7KKuc7FnfW7k9Un9-yqQitHhSDSkZEkA',
  stepDiscoverEvents:
    'https://lh3.googleusercontent.com/aida/ALJJyrC7l0yTkeNQuuf9iLOmLBvTuKkIUVcsfeNqvDLdgifPesX0cKKzPxVHCNNuIgd3FH0JCZ-hsR4Cp8p_T-xPDSeAUIjY4dQYLsgi-iUOrekGh4JDyhjlol-uvtSDzO-u-SM53XLHQFtZ4thu1Wrf7oaZUh7iyJgnuTaZ3hpZJ4tdoS6Fv4eGXDi0tk6aJLQmqrmTzZEIAfvJt6qO2fw7EeJ4EVeX1d-yoylZgg_JNcb4GU9dshyoTvgkDs-W-LA',
  stepQrPass:
    'https://lh3.googleusercontent.com/aida/ALJJyrCSy8jPoFdduxsT-9PFjQJ9v0HLWfLNlzNBBD1LLLjKkidSNdLUjOVaSi0_1eYg6zBjQE3B6XO6WLWVBd9b2_UXcz-Xb_G8ERD90fd3tM93fFd-c388iYAIiTvjBYl0P4oUJwE1hCiGt7cWe3jQTqbibTcJpzejeTI_7OPXPuQGm7FM3oY5ZTJk4O1is2fwXltL3In06M-WWeLsgtMyWdlKD_fI5uolEsQ9j3QisG5VcHm4x-VO',
  stepCheckIn:
    'https://lh3.googleusercontent.com/aida/ALJJyrB-nNMvSIl0AM_eZ6l10Iw8PazbnYO0bGyXNcINVViDJtbXwpnz4zoPJXy1ZwwHzSrdfSUaELYUE3J0bNIdv5bY2VRUsQhhJH6pXPVqGjJakongPHiClh_v7VOppxPzUdSF5aHO6dsWp13U0ZGLNyTrjZZrsCCIYB8PaXWyhI7pyOlkiJVg12n4yZaxfGinyQnryKJSh9k3xq-eDFijksf-FboeCBSFiqQXUo0DkB8kUWQMOc76',
  organizerGovernance:
    'https://lh3.googleusercontent.com/aida/ALJJyrDqwNJ6M0b-09tVXzAvoIXiMKkMmBuM_O90TsZkluLEMr8Hp7HJfIUCWUfmn_7vYoFQUR75FmCFD1iRuLb027U3iBc8hqbep84uELU8r50ZTOewqQaLHMP-BivdCwWJLzJ2VNn0sUeS9Ww_jShsB9ZvVxJhR5dsvHbWgW0pmFUEjjmdJXC7XyvNcX4NSczpWNYpqfTjYa2m6RhOXCmA-CFsdyJhPIOJ9I0TGdrb8SOZPyxF3H35e9RsY1PN42Dn',
};

export const INITIAL_EVENTS: CampusEvent[] = [
  {
    id: 'evt-summit',
    title: 'Annual Campus Tech & Systems Summit',
    category: 'Technology Conference',
    filterCategory: 'Tech Conference',
    dateBadge: 'Dec 14',
    dateFull: 'Dec 14, 2026',
    timeRange: '09:30 AM – 5:00 PM',
    scheduleShort: 'Dec 14, 2026 · 09:30 AM',
    deadline: 'Dec 12, 2026',
    dateWindow: 'upcoming',
    venue: 'Grand Innovation Hall',
    venueDetails: 'Engineering Block A, Level 2 · Capacity 450 · Accessible Seating & AV',
    venueImage: STITCH_IMAGES.venueInnovationHall,
    booked: 412,
    capacity: 450,
    free: true,
    popular: true,
    featured: true,
    status: 'Published',
    organizerName: 'Omar Khalid',
    organizerClub: 'Computer Science Society',
    organizerInitials: 'CS',
    organizerBio:
      'Verified student organization hosting technical summits, weekly coding labs, and annual hackathons.',
    shortDesc:
      'Full-day symposium covering distributed systems, cloud architecture, and research keynotes.',
    fullDesc:
      'A full-day technical symposium connecting computer science students, academic researchers, and enterprise systems engineers for keynotes, architecture deep dives, and live Q&A sessions.',
    image: STITCH_IMAGES.heroTechConference,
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
    id: 'evt-ai',
    title: 'Applied LLM Systems Workshop',
    category: 'AI & Machine Learning',
    filterCategory: 'AI & ML',
    dateBadge: 'Dec 16',
    dateFull: 'Dec 16, 2026',
    timeRange: '2:00 PM – 5:00 PM',
    scheduleShort: 'Dec 16, 2026 · 2:00 PM',
    deadline: 'Dec 15, 2026',
    dateWindow: 'week',
    venue: 'Engineering Lab 204',
    venueDetails: 'Engineering Block A · Capacity 120 · Workstations & Whiteboards',
    venueImage: STITCH_IMAGES.venueEngineeringLab,
    booked: 86,
    capacity: 120,
    free: true,
    popular: true,
    status: 'Published',
    organizerName: 'Omar Khalid',
    organizerClub: 'Computer Science Society',
    organizerInitials: 'CS',
    organizerBio:
      'Verified student organization hosting technical summits, weekly coding labs, and annual hackathons.',
    shortDesc:
      'Hands-on engineering lab covering retrieval pipelines, prompt evaluation, and deployment.',
    fullDesc:
      'Interactive three-hour workstation lab focused on structured retrieval-augmented generation, evaluation harnesses, latency profiling, and deterministic tool invocation.',
    image: STITCH_IMAGES.eventAiWorkshop,
    agenda: [
      {
        time: '02:00 PM – 02:45 PM',
        title: 'Vector Indexing & Chunking Benchmarks',
        speaker: 'Nadia Karim · ML Systems Lead',
      },
      {
        time: '03:00 PM – 04:15 PM',
        title: 'Hands-on Lab: Building an Evaluation Harness',
        speaker: 'Computer Science Society Lab Mentors',
      },
      {
        time: '04:15 PM – 05:00 PM',
        title: 'Production Deployment & Latency Budgets',
        speaker: 'Open Q&A & Code Walkthrough',
      },
    ],
  },
  {
    id: 'evt-codesprint',
    title: 'Campus CodeSprint 2026',
    category: 'Programming Competition',
    filterCategory: 'Hackathon',
    dateBadge: 'Dec 19',
    dateFull: 'Dec 19, 2026',
    timeRange: '9:00 AM – 9:00 PM',
    scheduleShort: 'Dec 19, 2026 · 9:00 AM',
    deadline: 'Dec 18, 2026',
    dateWindow: 'week',
    venue: 'Engineering Atrium',
    venueDetails: 'Central Campus · Capacity 200 · Hackathon Power & Modular Booths',
    venueImage: STITCH_IMAGES.venueEngineeringAtrium,
    booked: 178,
    capacity: 200,
    free: true,
    popular: true,
    status: 'Published',
    organizerName: 'Omar Khalid',
    organizerClub: 'Computer Science Society',
    organizerInitials: 'CS',
    organizerBio:
      'Verified student organization hosting technical summits, weekly coding labs, and annual hackathons.',
    shortDesc:
      '24-hour algorithmic and full-stack build challenge with enterprise engineering mentors.',
    fullDesc:
      'Fast-paced university coding sprint bringing together teams of up to four students to ship working prototypes across developer tooling, campus utilities, and climate tech.',
    image: STITCH_IMAGES.eventHackathon,
    agenda: [
      {
        time: '09:00 AM – 10:00 AM',
        title: 'Team Check-In & Problem Statement Briefing',
        speaker: 'Omar Khalid · Event Lead',
      },
      {
        time: '10:00 AM – 06:30 PM',
        title: 'Build Sprint & Mentor Office Hours',
        speaker: 'Visiting Partner Engineers',
      },
      {
        time: '07:00 PM – 09:00 PM',
        title: 'Live Prototype Demos & Awards',
        speaker: 'Faculty & Industry Jury',
      },
    ],
  },
  {
    id: 'evt-pitch',
    title: 'Founders & Venture Pitch Night',
    category: 'Entrepreneurship',
    filterCategory: 'Entrepreneurship',
    dateBadge: 'Dec 22',
    dateFull: 'Dec 22, 2026',
    timeRange: '6:00 PM – 8:30 PM',
    scheduleShort: 'Dec 22, 2026 · 6:00 PM',
    deadline: 'Dec 21, 2026',
    dateWindow: 'upcoming',
    venue: 'Business Auditorium B',
    venueDetails: 'Business Wing, Floor 1 · Capacity 180 · Podium Audio & Recording Rig',
    venueImage: STITCH_IMAGES.venueBusinessAuditorium,
    booked: 116,
    capacity: 180,
    free: true,
    popular: false,
    status: 'Published',
    organizerName: 'Sara Mansour',
    organizerClub: 'Campus Venture Guild',
    organizerInitials: 'CV',
    organizerBio:
      'Student entrepreneurship society connecting technical founders with campus incubators and mentors.',
    shortDesc:
      'Student-led startups present live demos to campus incubators and regional venture partners.',
    fullDesc:
      'Eight selected campus founding teams pitch live product demos and unit economics to university incubator directors and regional seed-stage investors.',
    image: STITCH_IMAGES.eventEntrepreneurship,
    agenda: [
      {
        time: '06:00 PM – 06:20 PM',
        title: 'Welcome & Campus Incubator Overview',
        speaker: 'Sara Mansour · Venture Guild',
      },
      {
        time: '06:20 PM – 07:45 PM',
        title: 'Live Startup Pitches & Jury Q&A',
        speaker: '8 Student Founding Teams',
      },
      {
        time: '07:45 PM – 08:30 PM',
        title: 'Founder Mixer & Demo Tables',
        speaker: 'Business Wing Foyer',
      },
    ],
  },
  {
    id: 'evt-science-expo',
    title: 'Robotics & Applied Science Expo',
    category: 'Science Exhibition',
    filterCategory: 'Science Expo',
    dateBadge: 'Dec 24',
    dateFull: 'Dec 24, 2026',
    timeRange: '11:00 AM – 4:00 PM',
    scheduleShort: 'Dec 24, 2026 · 11:00 AM',
    deadline: 'Dec 23, 2026',
    dateWindow: 'upcoming',
    venue: 'Engineering Atrium',
    venueDetails: 'Central Campus · Capacity 250 · Modular Research Booths',
    venueImage: STITCH_IMAGES.venueEngineeringAtrium,
    booked: 145,
    capacity: 250,
    free: true,
    popular: false,
    status: 'Published',
    organizerName: 'Zainab Farooq',
    organizerClub: 'IEEE Robotics Chapter',
    organizerInitials: 'IR',
    organizerBio:
      'Departmental robotics and embedded hardware group showcasing annual student engineering builds.',
    shortDesc:
      'Departmental hardware prototypes, autonomous drones, and renewable energy research booths.',
    fullDesc:
      'Explore 24 live hardware demonstrations built by undergraduate and graduate robotics teams, from autonomous rovers to low-power sensor arrays.',
    image: STITCH_IMAGES.eventScienceExpo,
    agenda: [
      {
        time: '11:00 AM – 01:00 PM',
        title: 'Open Floor Hardware Exhibitions',
        speaker: '24 Departmental Research Teams',
      },
      {
        time: '01:30 PM – 03:00 PM',
        title: 'Autonomous Navigation Arena Trials',
        speaker: 'IEEE Robotics Chapter',
      },
      {
        time: '03:00 PM – 04:00 PM',
        title: 'Poster Awards & Lab Tours',
        speaker: 'Engineering Faculty Panel',
      },
    ],
  },
  {
    id: 'evt-career-fair',
    title: 'Enterprise Engineering Career Fair',
    category: 'Career Development',
    filterCategory: 'Career',
    dateBadge: 'Dec 28',
    dateFull: 'Dec 28, 2026',
    timeRange: '10:00 AM – 4:00 PM',
    scheduleShort: 'Dec 28, 2026 · 10:00 AM',
    deadline: 'Dec 27, 2026',
    dateWindow: 'today',
    venue: 'Grand Innovation Hall',
    venueDetails: 'Engineering Block A, Level 2 · Capacity 400 · Partner Recruiting Booths',
    venueImage: STITCH_IMAGES.venueInnovationHall,
    booked: 340,
    capacity: 400,
    free: true,
    popular: true,
    status: 'Published',
    organizerName: 'Dr. Hassan Raza',
    organizerClub: 'University Career Center',
    organizerInitials: 'UC',
    organizerBio:
      'Central university career placement office connecting graduating cohorts with industry engineering teams.',
    shortDesc:
      'Meet technical recruiters and hiring managers from 28 partner software and hardware firms.',
    fullDesc:
      'Bring your resume and portfolio for same-day technical screenings, internship interviews, and engineering team Q&A with 28 recruiting partners.',
    image: STITCH_IMAGES.eventCareerFair,
    agenda: [
      {
        time: '10:00 AM – 12:30 PM',
        title: 'Morning Recruiting & Portfolio Reviews',
        speaker: '28 Partner Engineering Teams',
      },
      {
        time: '01:30 PM – 03:00 PM',
        title: 'Technical Interview Prep Clinic',
        speaker: 'Alumni Engineering Mentors',
      },
      {
        time: '03:00 PM – 04:00 PM',
        title: 'Fast-Track Internship Sign-Ups',
        speaker: 'University Career Center',
      },
    ],
  },
  {
    id: 'evt-iot-pending',
    title: 'Embedded Systems & IoT Showcase',
    category: 'Science Exhibition',
    filterCategory: 'Science Expo',
    dateBadge: 'Jan 06',
    dateFull: 'Jan 06, 2027',
    timeRange: '1:00 PM – 5:00 PM',
    scheduleShort: 'Jan 06, 2027 · 1:00 PM',
    deadline: 'Jan 04, 2027',
    dateWindow: 'upcoming',
    venue: 'Engineering Atrium',
    venueDetails: 'Central Campus · Capacity 160 · Lab Power & Modular Tables',
    venueImage: STITCH_IMAGES.venueEngineeringAtrium,
    booked: 0,
    capacity: 160,
    free: true,
    popular: false,
    status: 'Pending Approval',
    organizerName: 'Omar Khalid',
    organizerClub: 'IEEE Student Branch',
    organizerInitials: 'IE',
    organizerBio:
      'IEEE Student Branch organizing embedded electronics workshops and annual hardware showcases.',
    shortDesc:
      'Student embedded hardware prototypes, RISC-V boards, and low-power wireless telemetry demos.',
    fullDesc:
      'Student showcase highlighting custom PCB designs, embedded firmware demos, and smart-campus sensor nodes awaiting final admin approval.',
    image: STITCH_IMAGES.eventScienceExpo,
    agenda: [
      {
        time: '01:00 PM – 03:00 PM',
        title: 'Embedded Hardware Booth Walkthroughs',
        speaker: 'IEEE Student Branch',
      },
      {
        time: '03:30 PM – 05:00 PM',
        title: 'Live Firmware Debugging & Panel',
        speaker: 'Electrical Engineering Mentors',
      },
    ],
  },
  {
    id: 'evt-security-pending',
    title: 'Cloud Security & DevOps Bootcamp',
    category: 'Technology Conference',
    filterCategory: 'Tech Conference',
    dateBadge: 'Jan 10',
    dateFull: 'Jan 10, 2027',
    timeRange: '10:00 AM – 3:00 PM',
    scheduleShort: 'Jan 10, 2027 · 10:00 AM',
    deadline: 'Jan 08, 2027',
    dateWindow: 'upcoming',
    venue: 'Grand Innovation Hall',
    venueDetails: 'Engineering Block A, Level 2 · Capacity 220 · 4K Projection',
    venueImage: STITCH_IMAGES.venueInnovationHall,
    booked: 0,
    capacity: 220,
    free: true,
    popular: false,
    status: 'Pending Approval',
    organizerName: 'Bilal Ahmed',
    organizerClub: 'Cyber Defense Club',
    organizerInitials: 'CD',
    organizerBio:
      'Campus security engineering group running capture-the-flag labs and cloud hardening clinics.',
    shortDesc:
      'Zero-trust infrastructure, container hardening, and automated security auditing lab.',
    fullDesc:
      'Practical bootcamp walking through IAM least-privilege policies, CI/CD artifact signing, and live incident response tabletop drills.',
    image: STITCH_IMAGES.heroTechConference,
    agenda: [
      {
        time: '10:00 AM – 12:00 PM',
        title: 'Cloud IAM & Zero-Trust Foundations',
        speaker: 'Cyber Defense Club Leads',
      },
      {
        time: '01:00 PM – 03:00 PM',
        title: 'Container Security Lab & CTF Drill',
        speaker: 'Guest Cloud Security Engineers',
      },
    ],
  },
];

export const INITIAL_VENUES: CampusVenue[] = [
  {
    id: 'ven-innovation',
    name: 'Grand Innovation Hall',
    location: 'Engineering Block A, Level 2',
    zone: 'Engineering Block A',
    capacity: 450,
    status: 'Available',
    description:
      'Engineering Block A, Level 2 · Flagship tiered auditorium equipped with 4K laser projection, dual wireless mics, and livestream booth.',
    features: ['450 seats', '4K AV Suite', 'Wheelchair Access'],
    upcomingCount: 4,
    image: STITCH_IMAGES.venueInnovationHall,
  },
  {
    id: 'ven-atrium',
    name: 'Engineering Atrium & Center',
    location: 'Central Campus',
    zone: 'Central Campus',
    capacity: 200,
    status: 'Available',
    description:
      'Central Campus · Open modular hall with high-density power drops, gigabit Wi-Fi, and exhibition booths for hackathons and science expos.',
    features: ['200 seats', 'Hackathon Power', 'Modular Booths'],
    upcomingCount: 3,
    image: STITCH_IMAGES.venueEngineeringAtrium,
  },
  {
    id: 'ven-business',
    name: 'Business Auditorium B',
    location: 'Business Wing, Floor 1',
    zone: 'Business Wing',
    capacity: 180,
    status: 'Available',
    description:
      'Business Wing, Floor 1 · Acoustic seminar theater ideal for startup pitch nights, executive panels, and career talks.',
    features: ['180 seats', 'Podium Audio', 'Recording Rig'],
    upcomingCount: 2,
    image: STITCH_IMAGES.venueBusinessAuditorium,
  },
  {
    id: 'ven-lab204',
    name: 'Engineering Lab 204',
    location: 'Engineering Block A',
    zone: 'Engineering Block A',
    capacity: 120,
    status: 'High Demand',
    description:
      'Engineering Block A · Hands-on computing studio with dual-monitor workstations and collaborative lab tables.',
    features: ['120 seats', 'Workstations', 'Whiteboards'],
    upcomingCount: 5,
    image: STITCH_IMAGES.venueEngineeringLab,
  },
];

export const INITIAL_BOOKINGS: BookingRecord[] = [
  {
    id: 'bkg-1',
    passId: 'DEMO-PASS-8492',
    eventId: 'evt-summit',
    eventTitle: 'Annual Campus Tech & Systems Summit',
    schedule: 'Dec 14, 2026 · Grand Innovation Hall',
    venue: 'Grand Innovation Hall',
    image: STITCH_IMAGES.heroTechConference,
    status: 'Active',
    checkedIn: true,
    participantName: 'Tariq Al-Mansoor',
  },
  {
    id: 'bkg-2',
    passId: 'DEMO-PASS-9104',
    eventId: 'evt-ai',
    eventTitle: 'Applied LLM Systems Workshop',
    schedule: 'Dec 16, 2026 · Engineering Lab 204',
    venue: 'Engineering Lab 204',
    image: STITCH_IMAGES.eventAiWorkshop,
    status: 'Active',
    checkedIn: false,
    participantName: 'Tariq Al-Mansoor',
  },
  {
    id: 'bkg-3',
    passId: 'DEMO-PASS-7315',
    eventId: 'evt-career-fair',
    eventTitle: 'Enterprise Engineering Career Fair',
    schedule: 'Dec 28, 2026 · Grand Innovation Hall',
    venue: 'Grand Innovation Hall',
    image: STITCH_IMAGES.eventCareerFair,
    status: 'Active',
    checkedIn: false,
    participantName: 'Tariq Al-Mansoor',
  },
  {
    id: 'bkg-4',
    passId: 'DEMO-PASS-6021',
    eventId: 'evt-pitch',
    eventTitle: 'Autumn Product Architecture Forum',
    schedule: 'Nov 18, 2026 · Business Auditorium B',
    venue: 'Business Auditorium B',
    image: STITCH_IMAGES.eventEntrepreneurship,
    status: 'Completed',
    checkedIn: true,
    participantName: 'Tariq Al-Mansoor',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Registration confirmed',
    body: 'Demo pass ready for Annual Campus Tech Summit.',
    unread: true,
    timestamp: 'Just now',
  },
  {
    id: 'notif-2',
    title: 'Venue update',
    body: 'Applied LLM Systems Workshop starts at 2:00 PM in Engineering Lab 204.',
    unread: true,
    timestamp: '2h ago',
  },
];

export const INITIAL_PARTICIPANTS: ParticipantRow[] = [
  {
    id: 'prt-1',
    name: 'Tariq Al-Mansoor',
    email: 'tariq.mansoor@university.edu',
    department: 'Computer Science',
    batch: '2026',
    eventId: 'evt-summit',
    eventTitle: 'Annual Campus Tech & Systems Summit',
    passId: 'DEMO-PASS-8492',
    checkInStatus: 'Checked In',
  },
  {
    id: 'prt-2',
    name: 'Bilal Ahmed',
    email: 'bilal.ahmed@university.edu',
    department: 'Software Engineering',
    batch: '2027',
    eventId: 'evt-summit',
    eventTitle: 'Annual Campus Tech & Systems Summit',
    passId: 'DEMO-PASS-4418',
    checkInStatus: 'Registered',
  },
  {
    id: 'prt-3',
    name: 'Ayesha Siddiqui',
    email: 'ayesha.s@university.edu',
    department: 'Data Science & AI',
    batch: '2026',
    eventId: 'evt-ai',
    eventTitle: 'Applied LLM Systems Workshop',
    passId: 'DEMO-PASS-5190',
    checkInStatus: 'Registered',
  },
  {
    id: 'prt-4',
    name: 'Hamza Tariq',
    email: 'hamza.t@university.edu',
    department: 'Electrical Engineering',
    batch: '2025',
    eventId: 'evt-codesprint',
    eventTitle: 'Campus CodeSprint 2026',
    passId: 'DEMO-PASS-3302',
    checkInStatus: 'Checked In',
  },
];

export const INITIAL_ORG_REQUESTS: OrganizerRequest[] = [
  {
    id: 'req-1',
    applicant: 'Zainab Farooq',
    email: 'zainab.f@university.edu',
    department: 'Electrical Engineering',
    clubName: 'IEEE Hardware Chapter',
    reason: 'IEEE Hardware Workshop Series',
    status: 'Pending',
  },
];

export const INITIAL_USERS: PlatformUser[] = [
  {
    id: 'usr-1',
    name: 'Tariq Al-Mansoor',
    email: 'tariq@university.edu',
    department: 'Computer Science',
    batch: '2026',
    role: 'Participant',
    status: 'Active',
  },
  {
    id: 'usr-2',
    name: 'Omar Khalid',
    email: 'omar.k@university.edu',
    department: 'Computer Science',
    batch: '2025',
    role: 'Organizer',
    status: 'Active',
  },
  {
    id: 'usr-3',
    name: 'Dr. Hassan Raza',
    email: 'h.raza@university.edu',
    department: 'Faculty Administration',
    batch: 'Staff',
    role: 'Admin',
    status: 'Active',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    administrator: 'Dr. Hassan Raza',
    action: 'Approved Event',
    resource: 'Applied LLM Systems Workshop',
    timestamp: '2026-12-04 04:12',
  },
  {
    id: 'aud-2',
    administrator: 'Dr. Hassan Raza',
    action: 'Updated Venue Capacity',
    resource: 'Grand Innovation Hall',
    timestamp: '2026-12-03 16:40',
  },
];

export const INITIAL_SETTINGS: PlatformSettings = {
  requireAdminApproval: true,
  allow24hCancellation: true,
  autoGenerateQrPasses: true,
};

export const INITIAL_PROFILE: UserProfile = {
  fullName: 'Tariq Al-Mansoor',
  email: 'tariq.mansoor@university.edu',
  department: 'Computer Science',
  batch: '2026',
  mobile: '+1 (555) 234-8910',
  remindersEnabled: true,
};

export const CATEGORIES_LIST = [
  { name: 'Tech Conferences', filterKey: 'Tech Conference', count: 12, icon: 'terminal' },
  { name: 'AI & ML Workshops', filterKey: 'AI & ML', count: 9, icon: 'psychology' },
  { name: 'Hackathons', filterKey: 'Hackathon', count: 6, icon: 'code' },
  { name: 'Entrepreneurship', filterKey: 'Entrepreneurship', count: 5, icon: 'rocket_launch' },
  { name: 'Academic Seminars', filterKey: 'all', count: 7, icon: 'school' },
  { name: 'Career Development', filterKey: 'Career', count: 4, icon: 'work' },
  { name: 'Science Exhibitions', filterKey: 'Science Expo', count: 3, icon: 'science' },
  { name: 'Campus Sports', filterKey: 'all', count: 2, icon: 'sports_soccer' },
];
