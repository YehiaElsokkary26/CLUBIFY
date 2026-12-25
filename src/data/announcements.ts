import type { Announcement } from './types'

/**
 * Club posts for the Discover feed. Each one restates something published by
 * the named source (see docs/research/app_data_sources.md). None is written in
 * a club's voice, and none announces anything a club has not published.
 */
export const announcementPool: Announcement[] = [
  {
    id: 'insider-sound', clubId: 'guc-insider', targetAudience: 'All',
    createdAt: '2026-03-12T12:00:00', author: 'The Insider GUC',
    title: 'The Science Behind Sound: How Frequency Affects Our Emotions',
    body: 'A new article on the Insider GUC website, published 12 March 2026.\n\nRead it: https://insiderguc.wordpress.com/2026/03/12/the-science-behind-sound-how-frequency-affects-our-emotions/',
  },
  {
    id: 'insider-hamnet', clubId: 'guc-insider', targetAudience: 'All',
    createdAt: '2026-03-12T11:00:00', author: 'The Insider GUC',
    title: 'Hamnet…We Need to Debrief',
    body: 'The Insider on the film Hamnet, published 12 March 2026. Contains spoilers.\n\nRead it: https://insiderguc.wordpress.com/2026/03/12/hamnetwe-need-to-debrief/',
  },
  {
    id: 'insider-endings', clubId: 'guc-insider', targetAudience: 'All',
    createdAt: '2026-03-12T10:00:00', author: 'The Insider GUC',
    title: 'في حب النهايات المفتوحة',
    body: 'مقال على موقع The Insider GUC، نُشر في ١٢ مارس ٢٠٢٦.\n\nاقرأه: https://insiderguc.wordpress.com/2026/03/12/%d9%81%d9%8a-%d8%ad%d8%a8-%d8%a7%d9%84%d9%86%d9%87%d8%a7%d9%8a%d8%a7%d8%aa-%d8%a7%d9%84%d9%85%d9%81%d8%aa%d9%88%d8%ad%d8%a9/',
  },
  {
    id: 'insider-issue11', clubId: 'guc-insider', targetAudience: 'All',
    createdAt: '2025-05-22T12:00:00', author: 'The Insider GUC',
    title: '11th Issue',
    body: '"We\'re excited to announce that Insider GUC is back with a fresh new issue!"\n\nRead it: https://insiderguc.wordpress.com/2025/05/22/11th-issue/',
  },
  {
    id: 'innovators-qatar', clubId: 'guc-innovators', targetAudience: 'All',
    createdAt: '2026-01-25T12:00:00', author: 'Public results',
    title: 'GUC Innovators at Shell Eco-marathon Qatar 2026',
    body: 'The team took an energy-efficient car to Shell Eco-marathon Qatar, held 21 to 25 January 2026 at Lusail International Circuit in Doha.\n\nSources: official results listing and a team member\'s public project page.',
  },
  {
    id: 'tedx-2025', clubId: 'guc-tedx', targetAudience: 'All',
    createdAt: '2025-09-27T21:00:00', author: 'TED.com listing',
    title: 'TEDxGUC, 27 September 2025',
    body: 'Speakers listed by TED: Abdelrahman Ghareeb, Ahmed Samy, Aida Shaaban, Bassem Abdelmalek, Mostafa Adel, Mostafa Kamel, Mostafa Salem and Rami Hamdi.',
  },
  {
    id: 'tedx-salon-2025', clubId: 'guc-tedx', targetAudience: 'All',
    createdAt: '2025-05-10T21:00:00', author: 'TED.com listing',
    title: 'TEDxGUC Salon, 10 May 2025',
    body: 'TEDxGUC held a Salon at the GUC on 10 May 2025.',
  },
  {
    id: 'tedx-2024', clubId: 'guc-tedx', targetAudience: 'All',
    createdAt: '2024-09-28T21:00:00', author: 'TED.com listing',
    title: 'TEDxGUC, 28 September 2024',
    body: 'Speakers listed by TED: Amir Roushdy, Haitham Gheita, Manal Olama, Mohamed Ehab, Sherif El Sayed, Sohaila Omar, Yara Hesham and Yassin Mahgoub.',
  },
  {
    id: 'mun-milestones', clubId: 'guc-mun', targetAudience: 'All',
    createdAt: '2026-12-25T09:00:00', author: 'GUC website',
    title: 'GUC MUN milestones',
    body: '2014: launched the Junior Ambassadors programme for high-school students.\n2015: attended a UN conference at the United Nations headquarters in New York.\n2018: launched the ECOSOC project "Shagarha".\n2019: ran a breast cancer awareness campaign with Run for Yellow.\n\nSource: GUC Clubs and Organizations page.',
  },
  {
    id: 'inspire-events', clubId: 'guc-inspire', targetAudience: 'All',
    createdAt: '2026-12-25T09:00:00', author: 'GUC website',
    title: 'What INSPIRE runs',
    body: 'Every year INSPIRE organises the Premier League and a Cycling and Fast Miles event. It also lists the Olympics, the National League for EFAF and the 2016 Fencing World Cup in Egypt among its work.\n\nSource: GUC Clubs and Organizations page.',
  },
  {
    id: 'ayb-projects', clubId: 'guc-ayb', targetAudience: 'All',
    createdAt: '2026-12-25T09:00:00', author: 'GUC website',
    title: 'AYB GUC\'s long-running projects',
    body: 'Ramadan Squad: charity activities during Ramadan.\nGU League: a football league.\nJunior AYB Program: high-school students attend sessions at the GUC.\n\nSource: GUC Clubs and Organizations page.',
  },
  {
    id: 'athar-work', clubId: 'guc-athar', targetAudience: 'All',
    createdAt: '2026-12-25T09:00:00', author: 'GUC website',
    title: 'What Athar has done',
    body: 'Athar lists education, healthcare and job opportunities among its services in Mansheyet Nasser. It has run clothes donation and "El Eidya Fel Dolab" events, taken part in Cairo Runners in 2021 and 2022, and worked with the Egyptian Food Bank.\n\nSource: GUC Clubs and Organizations page.',
  },
  {
    id: 'ieee-record', clubId: 'guc-ieee', targetAudience: 'All',
    createdAt: '2026-12-25T09:00:00', author: 'GUC website',
    title: 'IEEE GUC\'s track record',
    body: 'The branch lists: hosting the 33rd International Conference on Microelectronics and the National Radio Conference, an international antenna propagation workshop, a Line Follower competition, and a talk at the GUC by the Minister of Telecommunications, Amr Talaat. It also supplies hardware packages to engineering students.\n\nSource: GUC Clubs and Organizations page.',
  },
  {
    id: 'revive-about', clubId: 'guc-revive', targetAudience: 'All',
    createdAt: '2026-12-25T09:00:00', author: 'GUC website',
    title: 'What REVIVE does',
    body: 'REVIVE gives university and high-school students a platform to work with business and academic leaders on entrepreneurial projects. Its category is Entrepreneurship and Sustainability.\n\nSource: GUC Clubs and Organizations page.',
  },
  {
    id: 'cura-about', clubId: 'guc-cura', targetAudience: 'All',
    createdAt: '2026-12-25T09:00:00', author: 'GUC website',
    title: 'What CURA is building towards',
    body: 'CURA works on locally developed prototypes of artificial limbs and assistive devices, and connects GUC students with organisations that support people with disabilities.\n\nSource: GUC Clubs and Organizations page.',
  },
  {
    id: 'vgs-paths', clubId: 'guc-vgs', targetAudience: 'All',
    createdAt: '2026-12-25T09:00:00', author: 'GUC website',
    title: 'VGS has two paths',
    body: 'Game Art and Design (GAD), and Game Design and Development (GDD). The club has hosted and organised multiple game jams.\n\nSource: GUC Clubs and Organizations page.',
  },
]
