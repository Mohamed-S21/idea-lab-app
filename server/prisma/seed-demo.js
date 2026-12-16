// DEMO DATA for presentations: fictional members with applications and registrations.
//   npm run db:seed:demo   -> creates them (needs DEMO_PASSWORD in .env)
//   npm run db:demo:clear  -> deletes them and everything they created
// Every demo account has isDemo = true and an email ending with @demo.idealab.test,
// so demo data can never be mixed up with real members.
// The people are fictional: real members appear on the site only if they agree.
import bcrypt from "bcryptjs";
import { prisma } from "../src/db/prisma.js";

const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 8) {
  console.error("Set DEMO_PASSWORD (8+ characters) in server/.env");
  process.exit(1);
}

// status = application status (null = no application yet). shown = appears on the Team page.
const DEMO_MEMBERS = [
  { firstName: "Awa", program: "MECHANICAL_ENGINEERING", semester: "S4", interest: "TECH", status: "ACCEPTED", shown: true },
  { firstName: "Ibrahima", program: "COMPUTER_SCIENCE", semester: "S6", interest: "TECH", status: "ACCEPTED", shown: true },
  { firstName: "Fatou", program: "ELECTRICAL_ENGINEERING", semester: "S2", interest: "DESIGN", status: "ACCEPTED", shown: true },
  { firstName: "Moussa", program: "MECHANICAL_ENGINEERING", semester: "GRADUATE", interest: "ENTREPRENEURSHIP", status: "ACCEPTED", shown: true },
  { firstName: "Mariama", program: "COMPUTER_SCIENCE", semester: "S3", interest: "COMMUNICATION", status: "ACCEPTED", shown: true },
  { firstName: "Ousmane", program: "ELECTRICAL_ENGINEERING", semester: "S7", interest: "ENTREPRENEURSHIP", status: "ACCEPTED", shown: false },
  { firstName: "Aminata", program: "PETROLEUM_GEOLOGY", semester: "S1", interest: "DESIGN", status: "PENDING", shown: false },
  { firstName: "Cheikh", program: "COMPUTER_SCIENCE", semester: "S5", interest: "TECH", status: "PENDING", shown: false },
  { firstName: "Khady", program: "PETROLEUM_GEOLOGY", semester: "S8", interest: "COMMUNICATION", status: "REJECTED", shown: false },
  { firstName: "Babacar", program: "ELECTRICAL_ENGINEERING", semester: "S3", interest: "TECH", status: null, shown: false },
];

const MOTIVATIONS = {
  TECH: "I want to build real projects with students from other majors.",
  DESIGN: "I like designing simple products and I want to learn by doing.",
  ENTREPRENEURSHIP: "I have a business idea and I want feedback and a team.",
  COMMUNICATION: "I want to help the club share its projects with other students.",
};

const passwordHash = await bcrypt.hash(password, 12);
const events = await prisma.event.findMany({ where: { status: "PUBLISHED" }, orderBy: { id: "asc" } });
const firstMeetup = events.find((event) => event.startsAt && event.startsAt < new Date());
const planned = events.filter((event) => event.startsAt === null);

let index = 0;
for (const person of DEMO_MEMBERS) {
  index++;
  const email = `demo-${person.firstName.toLowerCase()}@demo.idealab.test`;
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) continue; // already created by an earlier run

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      firstName: person.firstName,
      lastName: "Demo",
      isDemo: true,
      showOnSite: person.shown,
    },
  });

  if (person.status) {
    await prisma.application.create({
      data: {
        userId: user.id,
        program: person.program,
        semester: person.semester,
        interest: person.interest,
        motivation: MOTIVATIONS[person.interest],
        status: person.status,
        reviewedAt: person.status === "PENDING" ? null : new Date(),
      },
    });
  }

  // Most demo members attended the first meetup and joined one or two planned activities.
  const toJoin = [];
  if (firstMeetup && index <= 8) toJoin.push(firstMeetup);
  if (planned.length > 0) toJoin.push(planned[index % planned.length]);
  if (planned.length > 1 && index % 2 === 0) toJoin.push(planned[(index + 1) % planned.length]);
  for (const event of toJoin) {
    await prisma.registration.create({ data: { eventId: event.id, userId: user.id } });
  }
}

const count = await prisma.user.count({ where: { isDemo: true } });
console.log(`Demo data ready: ${count} demo members (password = DEMO_PASSWORD).`);
await prisma.$disconnect();
