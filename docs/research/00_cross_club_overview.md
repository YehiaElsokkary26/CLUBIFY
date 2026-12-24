# Cross-club overview (Phase 1)

> Public sources only; Instagram was not browsed. Generated 2026-12-24. Per-club files are in [`clubs/`](clubs/), and the data is in [`clubs.research.json`](clubs.research.json), validated against [`clubs.schema.json`](clubs.schema.json).

## Source coverage

The one source that covers every club is the official [GUC Clubs and Organizations page](https://guc.edu.eg/en/student_life/clubs_organizations). It has no last-updated date, and several entries look years old (e.g. REVIVE). TEDxGUC is the only club with a dated, recent public record (TED.com). For the other ten, nothing dated 2026 was found. Recent activity likely lives on Instagram, which is out of scope until you approve a browser session.

## Comparison matrix

| Club | Founded* | Genre | Members (sheet) | Latest dated public activity | Dated events found | Handle verified | Copy ready |
|---|---|---|---|---|---|---|---|
| [GUC MUN (Model United Nations)](clubs/mun.md) | 2008 | debate_simulation | 200–300 | 2019 | 5 | No | Draft |
| [GUC Innovators](clubs/innovators.md) | 2016 | engineering_competition | 50–100 | 2020 | 3 | No | Draft |
| [REVIVE](clubs/revive.md) | 2011 | unclear | 100–200 | Not found | 0 | No | No |
| [INSPIRE](clubs/inspire.md) | 2013 | sports_fitness | 100–200 | 2016 | 2 | No | Draft |
| [TEDxGUC](clubs/tedx.md) | 2012 | talks_media | 100–200 | 2025-09-27 | 11 | No | Draft |
| [ATHAR](clubs/athar.md) | 2013 | community_service | 100–200 | 2022 | 2 | No | Draft |
| [AYB GUC (Alashanek ya Balady)](clubs/ayb.md) | 2009 | community_service | 100–200 | 2013-02-01 | 1 | No | Draft |
| [IEEE GUC Student Branch](clubs/ieee.md) | 2013 | technical_professional | 200–300 | 2021-08-21 | 1 | No | Draft |
| [The Insider GUC](clubs/insider.md) | 2011 | media_journalism | 100–200 | 2025 | 2 | No | Draft |
| [CURA](clubs/cura.md) | 2022 | engineering_impact | 100–200 | 2022 | 1 | No | Draft |
| [Vector Game Studio (VGS)](clubs/vgs.md) | 2017 | creative_tech | 100–200 | 2023-05-04 | 1 | No | Draft |

*From the GUC page, except The Insider (2011, from its own 2025 special issue; the GUC page says 2012).

## Tag taxonomy (30 tags)

| Tag | Meaning | Clubs |
|---|---|---|
| `debate` | Structured argument and negotiation | mun |
| `public-speaking` | Speaking in front of an audience | mun, tedx |
| `research` | Reading, investigating, writing position papers | mun, cura |
| `leadership` | Running teams and projects | mun, ieee |
| `social-impact` | Work that benefits people outside the university | mun, athar, ayb, cura |
| `charity-volunteering` | Donations, drives and volunteer work | athar, ayb |
| `teaching` | Teaching or mentoring others | athar, ayb |
| `community-development` | Long-term work with one community | athar, ayb |
| `engineering` | Engineering projects | innovators, ieee, cura |
| `electronics-robotics` | Circuits, embedded systems, robots | ieee, cura |
| `automotive` | Vehicles and e-mobility | innovators |
| `biomedical` | Health and assistive technology | cura |
| `hands-on-building` | Making physical things | innovators, cura |
| `programming` | Writing software | vgs |
| `game-development` | Making video games | vgs |
| `design-art` | Visual design, art and illustration | innovators, insider, vgs |
| `media` | Video, photo, social media content | tedx, insider |
| `journalism-writing` | Reporting, editing, writing | insider |
| `marketing` | Promotion, branding, sponsorship | tedx |
| `event-organising` | Planning and running events | revive, inspire, tedx |
| `talks-ideas` | Talks, salons, intellectual events | tedx, ieee, insider |
| `sports` | Playing or organising sport | inspire, ayb |
| `health-fitness` | Wellbeing and health awareness | inspire, athar |
| `competitions` | Entering or running competitions | innovators, inspire, ieee, vgs |
| `entrepreneurship` | Startups and business projects | innovators, revive |
| `sustainability` | Environment and clean tech | innovators, revive |
| `fashion` | Fashion and styling | revive |
| `social` | Meeting people, outings, fun | revive, inspire, insider |
| `workshops` | Skill-building sessions | ieee, vgs |
| `conferences-trips` | Conferences and travel | mun |

## Gaps

**In the data**

- No recruitment months for any club. Every `recruitment_months` is empty.
- `active_this_semester` is unverified (null) for all 11 clubs.
- No post dates: we read no social posts, so `post_date` is null everywhere.
- Committees are only known from our sheet (5 clubs) or the GUC page (MUN, VGS); 5 clubs have none.
- Founding years in the seed disagree with the GUC page for 7 clubs (MUN, TEDx, ATHAR, AYB, IEEE, VGS, REVIVE).
- Two sheet descriptions are wrong: INSIDER (copy of INNOVATORS) and REVIVE (conflicts with the official description).
- INNOVATORS has no confirmed Instagram account.

**In the catalogue.** The GUC page lists 9 clubs that CLUBIFY doesn't include:

| Club | Est. | Focus |
|---|---|---|
| SPSA | 2006 | Health awareness (pharmacy students) |
| AIESEC in GUC | 2010 | Cultural exchange, leadership |
| Music Ensemble | 2010 | Music |
| GUC TCS | 2011 | Theatre and cinema |
| GDG GUC | 2016 | Technology community |
| ASME | 2017 | Mechanical engineering |
| ASCE | 2018 | Civil engineering |
| ElWarsha | 2019 | Arts workshops |
| Qubit | 2022 | Quantum computing |

There is no music, theatre, arts or entrepreneurship club in the app today (unless REVIVE is still entrepreneurship). Music Ensemble, TCS and ElWarsha would fill the creative gap; GDG and Qubit would add tech variety.

## Club Match quiz (draft)

Each answer adds weights to tags. A club's score is the sum of the weights of its tags, divided by the square root of its tag count, so clubs with many tags don't win by default. Show the top 3.

**Q1. What would you rather do on a free afternoon?**

| Answer | Tag weights |
|---|---|
| Argue a point with friends | debate +3, public-speaking +2 |
| Build or fix something | hands-on-building +3, engineering +2 |
| Play a match or go for a run | sports +3, health-fitness +2 |
| Help out at a charity | charity-volunteering +3, social-impact +2 |

**Q2. Which skill do you most want to grow?**

| Answer | Tag weights |
|---|---|
| Speaking and negotiating | public-speaking +3, debate +2 |
| Engineering or coding | engineering +2, programming +2, electronics-robotics +1 |
| Writing, design or media | journalism-writing +2, design-art +2, media +2 |
| Planning and running events | event-organising +3, leadership +1 |

**Q3. Pick a project to spend a semester on**

| Answer | Tag weights |
|---|---|
| An electric car for a competition | automotive +3, competitions +2, sustainability +1 |
| A prosthetic arm | biomedical +3, social-impact +2, hands-on-building +1 |
| A video game | game-development +3, programming +1, design-art +1 |
| A 1,000-person event | event-organising +2, talks-ideas +2, marketing +1 |

**Q4. How do you feel about competing?**

| Answer | Tag weights |
|---|---|
| Love it, the bigger the stage the better | competitions +3 |
| Fine, as long as it's a team effort | competitions +1, leadership +1 |
| I'd rather create than compete | design-art +1, journalism-writing +1, game-development +1 |
| I'd rather help people | social-impact +2, charity-volunteering +1 |

**Q5. Which cause matters most to you?**

| Answer | Tag weights |
|---|---|
| Poverty and education | community-development +3, teaching +2 |
| Health and disability | biomedical +2, health-fitness +2 |
| Climate and clean tech | sustainability +3, automotive +1 |
| Free expression and ideas | journalism-writing +2, talks-ideas +2 |

**Q6. What's your ideal team role?**

| Answer | Tag weights |
|---|---|
| The speaker or face of the team | public-speaking +2, marketing +1 |
| The builder or engineer | engineering +2, hands-on-building +1, electronics-robotics +1 |
| The creative: visuals, words, sound | design-art +2, media +2 |
| The organiser who makes it happen | event-organising +2, leadership +2 |

**Q7. Which sounds most fun?**

| Answer | Tag weights |
|---|---|
| A Model UN committee session | debate +3, research +1 |
| A 48-hour game jam | game-development +3, competitions +1 |
| A campus football league | sports +3, event-organising +1 |
| A TEDx-style talk night | talks-ideas +3, public-speaking +1 |

**Q8. How much time can you give each week?**

| Answer | Tag weights |
|---|---|
| A few hours | (neutral) |
| A solid chunk, I want to go deep | competitions +1, hands-on-building +1 |
| Mostly around big events | event-organising +1 |
| Steady, regular volunteering | charity-volunteering +1, teaching +1 |

**Q9. What do you want out of a club?**

| Answer | Tag weights |
|---|---|
| Friends and a social life | social +3, sports +1 |
| A portfolio or CV boost | workshops +2, engineering +1, journalism-writing +1 |
| Real-world impact | social-impact +3, community-development +1 |
| Leadership experience | leadership +3, event-organising +1 |

### Test personas

Scored with the real data by the generator script. ✅ means the expected club ranked first.

| Persona | Answers (Q1–Q9, 0-based) | Expected | Top 3 | Pass |
|---|---|---|---|---|
| Laila, political science-minded, loves debating | [0, 0, 3, 0, 3, 0, 0, 1, 3] | mun | mun (7.8), tedx (7.2), ieee (4.5) | ✅ |
| Omar, mechanical engineering, wants to build things | [1, 1, 0, 0, 2, 1, 1, 1, 1] | innovators | innovators (10.2), ieee (7.3), vgs (6.3) | ✅ |
| Nour, pharmacy, wants to help people with disabilities | [3, 1, 1, 3, 1, 1, 0, 3, 2] | cura | cura (9.4), athar (8.0), ayb (7.2) | ✅ |
| Youssef, CS student and gamer | [1, 1, 2, 2, 3, 2, 1, 1, 1] | vgs | vgs (8.0), innovators (5.7), insider (5.4) | ✅ |
| Mariam, social and sporty | [2, 3, 3, 1, 1, 3, 2, 2, 0] | inspire | inspire (10.7), tedx (5.4), revive (5.4) | ✅ |
| Karim, writer and design student | [3, 2, 3, 2, 3, 2, 3, 2, 1] | insider | insider (9.8), tedx (7.2), ieee (4.1) | ✅ |
| Hana, volunteers every Ramadan | [3, 3, 3, 3, 0, 3, 2, 3, 2] | ayb | ayb (9.8), athar (8.5), tedx (4.9) | ✅ |

Known limits: REVIVE's tags are a guess until the club confirms its focus, and ATHAR and AYB share most tags, so they will often tie. A follow-up question (one district vs. year-round campaigns) could split them.

## Marketing insights

These are inferences from the research, not club statements.

- **Lead with track record.** Several clubs have long, concrete histories that make strong copy: AYB's 11-year Ramadan Squad, INSPIRE's yearly Premier League, TEDx's 1,000+ audience, Innovators' Shell Eco-marathon entries since 2017.
- **Seasonality is predictable for TEDx.** A Salon every May and a main event every September or October (2023–2025). The app could surface TEDx recruitment around those windows once dates are confirmed.
- **Fix the copy before launch.** The seed has invented details (e.g. motto, member-of-the-month quotes, campaign figures). Phase 1 copy only uses sourced facts.
- **Instagram is the missing piece.** Every club's 2026 activity, recruitment calls and brand style depend on it. One approved, manual browser pass (no scraping) would close most gaps.
- **Engineering is crowded, creative is empty.** Four of 11 clubs are engineering or tech (Innovators, IEEE, CURA, VGS). Adding music, theatre or arts clubs from the GUC list would make the app useful to more students.
