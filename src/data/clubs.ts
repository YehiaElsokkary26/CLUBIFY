import type { Club, ClubEvent } from './types'

// Every value here comes from the club's row in data/club_info.csv or from a
// public source listed in docs/research/app_data_sources.md. Where nothing
// reliable is known (recruitment, leadership, contact email) the field is left
// empty. Do not fill gaps with sample values.
// memberCount is the lower end of the range in data/club_info.csv.

export const clubs: Club[] = [
  {
    id: 'guc-inspire',
    name: 'INSPIRE',
    slug: 'inspire',
    category: 'Sports',
    logo: '/club-logos/inspire.png',
    coverImage: '',
    description: 'INSPIRE is an athletic club founded at the German University in Cairo in March 2013. It aims to plant the idea of a healthy lifestyle, and describes itself as the only club at the GUC promoting both athletic conduct and health awareness.',
    mission: 'To promote both athletic conduct and health awareness.',
    memberCount: 100,
    founded: 2013,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/gucinspire/' },
    tags: ['Sports', 'Health', 'Events'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [
      { id: 'inspire-0', name: 'HR', description: '', spotsAvailable: 0 },
      { id: 'inspire-1', name: 'PR', description: '', spotsAvailable: 0 },
      { id: 'inspire-2', name: 'Events', description: '', spotsAvailable: 0 },
      { id: 'inspire-3', name: 'Marketing', description: '', spotsAvailable: 0 },
      { id: 'inspire-4', name: 'Logistics', description: '', spotsAvailable: 0 },
    ],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who want to play or organise sport and care about healthy living.',
  },
  {
    id: 'guc-mun',
    name: 'GUC MUN',
    slug: 'mun',
    category: 'Academic',
    logo: '/club-logos/mun.png',
    coverImage: '',
    description: 'The German University in Cairo Model United Nations is a simulation of the United Nations, specifically the Security Council and the General Assembly Third Committee, with its titles and formal protocols.',
    mission: 'To provide a high-quality learning experience that prepares students to realise their potential and develop their competences, so they can help others and their societies.',
    memberCount: 200,
    founded: 2008,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/gucmun/' },
    tags: ['Debate', 'Diplomacy', 'Public Speaking'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [
      { id: 'mun-0', name: 'General Assembly', description: '', spotsAvailable: 0 },
      { id: 'mun-1', name: 'Security Council', description: '', spotsAvailable: 0 },
      { id: 'mun-2', name: 'ECOSOC', description: '', spotsAvailable: 0 },
    ],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who want to practise debate, diplomacy and public speaking.',
  },
  {
    id: 'guc-revive',
    name: 'REVIVE',
    slug: 'revive',
    category: 'Community',
    logo: '/club-logos/revive.png',
    coverImage: '',
    description: 'REVIVE is a platform for university and high-school students to work with business and academic leaders on entrepreneurial projects that help people turn opportunities into real, sustainable progress for themselves and their communities.',
    mission: 'Engage the next generation of entrepreneurial leaders to use innovation and business principles for the improvement of the Egyptian community.',
    memberCount: 100,
    founded: 2011,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/revive.guc/' },
    tags: ['Entrepreneurship', 'Sustainability', 'Community'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [
      { id: 'revive-0', name: 'TD', description: '', spotsAvailable: 0 },
      { id: 'revive-1', name: 'Marketing', description: '', spotsAvailable: 0 },
      { id: 'revive-2', name: 'Branding', description: '', spotsAvailable: 0 },
      { id: 'revive-3', name: 'Projects', description: '', spotsAvailable: 0 },
    ],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students interested in entrepreneurship and sustainability.',
  },
  {
    id: 'guc-ieee',
    name: 'IEEE',
    slug: 'ieee',
    category: 'Technology',
    logo: '/club-logos/ieee.png',
    coverImage: '',
    description: 'IEEE GUC is the university\'s student branch of IEEE, a non-profit global organisation dedicated to advancing technology for the benefit of humanity.',
    mission: 'To inspire students to innovate for a better future through events, workshops, sessions and educational activities.',
    memberCount: 200,
    founded: 2013,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/ieeegucsb/' },
    tags: ['Engineering', 'Technology', 'Workshops'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who want to learn and build with technology.',
  },
  {
    id: 'guc-vgs',
    name: 'VGS',
    slug: 'vgs',
    category: 'Technology',
    logo: '/club-logos/vgs.png',
    coverImage: '',
    description: 'Vector Game Studio is an educational club that teaches video game creation from scratch, with two paths: Game Art and Design (GAD) and Game Design and Development (GDD). By the end of the year, GAD and GDD members together can create a complete video game.',
    mission: 'Empowering passionate video game developers to go beyond their limits in creativity and career achievements, with the tools and guidance to build a video game from scratch.',
    memberCount: 100,
    founded: 2017,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/vgsguc/', facebook: 'https://www.facebook.com/vgsguc/' },
    tags: ['Game Development', 'Game Art', 'Game Design'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [
      { id: 'vgs-0', name: 'Game Art and Design (GAD)', description: '', spotsAvailable: 0 },
      { id: 'vgs-1', name: 'Game Design and Development (GDD)', description: '', spotsAvailable: 0 },
    ],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who want to make games, as artists, designers or programmers.',
  },
  {
    id: 'guc-athar',
    name: 'ATHAR',
    slug: 'athar',
    category: 'Community',
    logo: '/club-logos/athar.png',
    coverImage: '',
    description: 'Athar works to improve people\'s quality of thinking to suit a modern way of living, raise awareness and build social bridges with the help of GUC students. Its developmental services in Mansheyet Nasser include education, healthcare and job opportunities.',
    mission: 'To use the energy and potential of GUC students to create sustainable models in education and economic empowerment for impoverished communities.',
    memberCount: 100,
    founded: 2013,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/athar_guc/' },
    tags: ['Community Service', 'Education', 'Volunteering'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who want to volunteer in community development.',
  },
  {
    id: 'guc-cura',
    name: 'CURA',
    slug: 'cura',
    category: 'Technology',
    logo: '/club-logos/cura.png',
    coverImage: '',
    description: 'CURA is a community of students using technology to address challenges such as amputation and paraplegia, working on prototypes of artificial limbs and assistive devices.',
    mission: 'To empower individuals with disabilities through technology and better assistive devices, championing locally developed prototypes.',
    memberCount: 100,
    founded: 2022,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/curaxguc/' },
    tags: ['Assistive Technology', 'Engineering', 'Innovation'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students from any discipline who want to build assistive technology.',
  },
  {
    id: 'guc-ayb',
    name: 'AYB',
    slug: 'ayb',
    category: 'Community',
    logo: '/club-logos/ayb.png',
    coverImage: '',
    description: 'Alashanek ya Balady GUC (AYB-GUC) is a franchise of the AYB sustainable development association. It follows a family-based development approach, targeting poor communities with its development programmes.',
    mission: 'To develop districts and orphanages in need through developmental, educational, social and economic projects.',
    memberCount: 100,
    founded: 2009,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/ayb_guc/', facebook: 'https://www.facebook.com/AYB.GUC' },
    tags: ['Community Development', 'Charity', 'Volunteering'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who want to work on charity and sustainable development.',
  },
  {
    id: 'guc-tedx',
    name: 'TEDxGUC',
    slug: 'tedx',
    category: 'Academic',
    logo: '/club-logos/tedx.png',
    coverImage: '',
    description: 'TEDxGUC independently organises local events that bring people together to spark deep discussions and connections, in the spirit of ideas worth spreading.',
    mission: 'Spread ideas.',
    memberCount: 100,
    founded: 2012,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/tedxguc__/' },
    tags: ['Talks', 'Events', 'Ideas'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [
      { id: 'tedx-0', name: 'Curation', description: '', spotsAvailable: 0 },
      { id: 'tedx-1', name: 'Marketing', description: '', spotsAvailable: 0 },
      { id: 'tedx-2', name: 'Media', description: '', spotsAvailable: 0 },
      { id: 'tedx-3', name: 'PR', description: '', spotsAvailable: 0 },
      { id: 'tedx-4', name: 'Logistics', description: '', spotsAvailable: 0 },
      { id: 'tedx-5', name: 'HR', description: '', spotsAvailable: 0 },
    ],
    events: [
      {
        id: 'ev-tedx-2025-09-27', clubId: 'guc-tedx', type: 'Talk',
        title: 'TEDxGUC', date: '2025-09-27', time: '4:00 PM', location: 'German University in Cairo',
        description: 'Speakers listed by TED: Abdelrahman Ghareeb, Ahmed Samy, Aida Shaaban, Bassem Abdelmalek, Mostafa Adel, Mostafa Kamel, Mostafa Salem and Rami Hamdi.',
      },
      {
        id: 'ev-tedx-2025-05-10', clubId: 'guc-tedx', type: 'Talk',
        title: 'TEDxGUC Salon', date: '2025-05-10', time: '', location: 'German University in Cairo',
        description: 'A TEDx Salon, listed on TED.com.',
      },
      {
        id: 'ev-tedx-2024-09-28', clubId: 'guc-tedx', type: 'Talk',
        title: 'TEDxGUC', date: '2024-09-28', time: '', location: 'German University in Cairo',
        description: 'Speakers listed by TED: Amir Roushdy, Haitham Gheita, Manal Olama, Mohamed Ehab, Sherif El Sayed, Sohaila Omar, Yara Hesham and Yassin Mahgoub.',
      },
      {
        id: 'ev-tedx-2024-05-11', clubId: 'guc-tedx', type: 'Talk',
        title: 'TEDxGUC Salon', date: '2024-05-11', time: '', location: 'Cairo',
        description: 'A TEDx Salon, listed on TED.com.',
      },
      {
        id: 'ev-tedx-2023-10-09', clubId: 'guc-tedx', type: 'Talk',
        title: 'TEDxGUC', date: '2023-10-09', time: '', location: 'Cairo',
        description: 'A TEDx event, listed on TED.com.',
      },
    ],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who want to organise talks and events around ideas.',
  },
  {
    id: 'guc-insider',
    name: 'INSIDER',
    slug: 'insider',
    category: 'Media',
    logo: '/club-logos/insider.png',
    coverImage: '',
    description: 'The Insider GUC was founded to be the first independent student-run newspaper at the German University in Cairo, and grew into a platform where students express themselves through the newspaper, social media, events and campaigns.',
    mission: 'To give all students a safe space to express their thoughts to a large audience.',
    memberCount: 100,
    founded: 2012,
    contactEmail: '',
    socialLinks: { instagram: 'https://www.instagram.com/insiderguc/', website: 'https://insiderguc.wordpress.com' },
    tags: ['Journalism', 'Writing', 'Media'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [],
    events: [],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who like to write, in English or Arabic, or work on a publication.',
  },
  {
    id: 'guc-innovators',
    name: 'INNOVATORS',
    slug: 'innovators',
    category: 'Technology',
    logo: '/club-logos/innovators.png',
    coverImage: '',
    description: 'GUC Innovators is a multidisciplinary student team that builds electric vehicles. It has competed in Shell Eco-marathon Asia since 2017 and in the Electric Vehicle Egyptian Rally (EVER) since 2020, with students from Engineering and Materials Science, Computer Science, Applied Arts and Management Technology.',
    mission: 'To achieve ranking awards in international student competitions and work on cultural exchange between students from different countries and educational levels.',
    memberCount: 50,
    founded: 2016,
    contactEmail: '',
    socialLinks: { linkedin: 'https://www.linkedin.com/company/guc-innovators' },
    tags: ['Electric Vehicles', 'Engineering', 'Competitions'],
    isRecruiting: false,
    spotsLeft: 0,
    committees: [],
    events: [
      {
        id: 'ev-innovators-2026-01-21', clubId: 'guc-innovators', type: 'Competition',
        title: 'Shell Eco-marathon Qatar 2026', date: '2026-01-21', time: '', location: 'Lusail International Circuit, Doha',
        description: 'The competition ran from 21 to 25 January 2026. GUC Innovators took part.',
      },
    ],
    members: [],
    spotlightContent: {},
    whoShouldJoin: 'Students who want to design, build and race energy-efficient electric vehicles.',
  },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

export const getClubBySlug = (slug: string): Club | undefined =>
  clubs.find((c) => c.slug === slug)

export const getClubById = (id: string): Club | undefined =>
  clubs.find((c) => c.id === id)

export const getRecruitingClubs = (): Club[] =>
  clubs.filter((c) => c.isRecruiting)

export function computeClubOfWeek(clubsData: Club[] = clubs): Club {
  const today = new Date()
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
  const maxMembers = Math.max(...clubsData.map((c) => c.memberCount))

  const scored = clubsData.map((club) => {
    const memberScore = (club.memberCount / maxMembers) * 40
    const eventScore = Math.min(club.events.length * 10, 30)
    const recruitScore = club.isRecruiting ? (club.spotsLeft && club.spotsLeft > 10 ? 20 : 10) : 0
    const recentEvent = club.events.some((e) => {
      const d = new Date(e.date)
      return d >= thirtyDaysAgo && d <= today
    })
    return { club, score: memberScore + eventScore + recruitScore + (recentEvent ? 10 : 0) }
  })

  return scored.sort((a, b) => b.score - a.score)[0].club
}

export function getClubHighlights(count = 4, clubsData: Club[] = clubs): Array<{ club: Club; event: ClubEvent }> {
  const today = new Date()
  const results: Array<{ club: Club; event: ClubEvent }> = []
  for (const club of clubsData) {
    const upcoming = club.events
      .filter((e) => new Date(e.date) >= today)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    if (upcoming.length > 0) results.push({ club, event: upcoming[0] })
  }
  return results
    .sort((a, b) => new Date(a.event.date).getTime() - new Date(b.event.date).getTime())
    .slice(0, count)
}
