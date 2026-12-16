import session from "express-session";

const ONE_HOUR = 60 * 60 * 1000;

export class PrismaSessionStore extends session.Store {
  constructor(prisma, { ttlMs }) {
    super();
    this.prisma = prisma;
    this.ttlMs = ttlMs;

    setInterval(() => this.removeExpired(), ONE_HOUR).unref();
  }

  expiryDate(sess) {
    const expires = sess?.cookie?.expires;
    return expires ? new Date(expires) : new Date(Date.now() + this.ttlMs);
  }

  get(sid, done) {
    this.prisma.session
      .findUnique({ where: { sid } })
      .then((row) => {
        if (!row || row.expiresAt < new Date()) return done(null, null);
        done(null, row.data);
      })
      .catch(done);
  }

  set(sid, sess, done) {
    const data = JSON.parse(JSON.stringify(sess));
    const values = {
      data,
      expiresAt: this.expiryDate(sess),
      userId: sess.userId ?? null,
    };
    this.prisma.session
      .upsert({ where: { sid }, create: { sid, ...values }, update: values })
      .then(() => done?.())
      .catch((error) => done?.(error));
  }

  destroy(sid, done) {
    this.prisma.session
      .deleteMany({ where: { sid } })
      .then(() => done?.())
      .catch((error) => done?.(error));
  }

  touch(sid, sess, done) {
    this.prisma.session
      .updateMany({ where: { sid }, data: { expiresAt: this.expiryDate(sess) } })
      .then(() => done?.())
      .catch((error) => done?.(error));
  }

  removeExpired() {
    return this.prisma.session
      .deleteMany({ where: { expiresAt: { lt: new Date() } } })
      .catch((error) => console.error("Could not remove expired sessions:", error.message));
  }
}

export function destroyUserSessions(prisma, userId) {
  return prisma.session.deleteMany({ where: { userId } });
}
