// express-session uses callbacks. These small helpers turn them into promises,
// so the routes can simply "await" them.

// A new session id at login prevents "session fixation":
// an attacker cannot give you a session id before you log in and reuse it after.
export function startSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = userId;
      req.session.save((saveError) => (saveError ? reject(saveError) : resolve()));
    });
  });
}

export function endSession(req) {
  return new Promise((resolve, reject) => {
    if (!req.session) return resolve();
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}
