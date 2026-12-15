// A session store for express-session that saves sessions in Postgres with Prisma.
// Why: the default MemoryStore loses every session when Render restarts the server,
// so everybody would be logged out. Here sessions survive a restart.
//
// express-session calls these 4 methods. Each one gets a callback "done(error, result)".
import session from "express-session";

const ONE_HOUR = 60 * 60 * 1000;

export class PrismaSessionStore extends session.Store {
  constructor(prisma, { ttlMs }) {
    super();
    this.prisma = prisma;
    this.ttlMs = ttlMs;

    // Delete old sessions once an hour. unref() lets the process stop normally.
    setInterval(() => this.removeExpired(), ONE_HOUR).unref();
  }

  // The session ends when its cookie ends.
  expiryDate(sess) {
    const expires = sess?.cookie?.expires;
    return expires ? new Date(expires) : new Date(Date.now() + this.ttlMs);
  }

  // Read a session. An expired one counts as "no session".
  get(sid, done) {
    this.prisma.session
      .findUnique({ where: { sid } })
      .then((row) => {
        if (!row || row.expiresAt < new Date()) return done(null, null);
        done(null, row.data);
      })
      .catch(done);
  }

  // Create or replace a session. We also keep userId in its own column,
  // so we can delete all sessions of one user (password reset, deactivation).
  set(sid, sess, done) {
    const data = JSON.parse(JSON.stringify(sess)); // plain JSON (dates become strings)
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

  // Delete a session (logout).
  destroy(sid, done) {
    this.prisma.session
      .deleteMany({ where: { sid } })
      .then(() => done?.())
      .catch((error) => done?.(error));
  }

  // Called on each request with "rolling" sessions: pushes the expiry date back.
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

// Logs a user out on every device (used after a password reset or a deactivation).
export function destroyUserSessions(prisma, userId) {
  return prisma.session.deleteMany({ where: { userId } });
}
