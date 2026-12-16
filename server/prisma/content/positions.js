// The club roles of my midterm. All closed at the start:
// the admin opens a role when the club wants applications for it.
export const POSITIONS = [
  {
    titleEn: "President",
    titleFr: "Président",
    descriptionEn: "Leads the club and its relaunch.",
    descriptionFr: "Dirige le club et sa relance.",
    sortOrder: 1,
    photoUrl: "/images/president.jpg",
    heldByAdmin: true, // the founder, Mohamed Saly SARR
  },
  {
    titleEn: "Vice-President",
    titleFr: "Vice-président",
    descriptionEn: "Helps the president and leads the club when the president is away.",
    descriptionFr: "Aide le président et dirige le club en son absence.",
    sortOrder: 2,
  },
  {
    titleEn: "Secretary-General",
    titleFr: "Secrétaire général",
    descriptionEn: "Organises the meetings and keeps the club documents.",
    descriptionFr: "Organise les réunions et garde les documents du club.",
    sortOrder: 3,
  },
  {
    titleEn: "Treasurer",
    titleFr: "Trésorier",
    descriptionEn: "Follows the club budget with Student Affairs.",
    descriptionFr: "Suit le budget du club avec le Student Affairs.",
    sortOrder: 4,
  },
  {
    titleEn: "Communications Lead",
    titleFr: "Responsable communication",
    descriptionEn: "Shares the club activities with the students: posts, posters, announcements.",
    descriptionFr: "Fait connaître les activités du club aux étudiants : publications, affiches, annonces.",
    sortOrder: 5,
  },
];
