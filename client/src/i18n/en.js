// English texts of the interface. Keys are grouped by page or feature.
// The French file (fr.js) has exactly the same keys.
export const en = {
  common: {
    appName: "DAUST IDEA LAB",
    loading: "Loading…",
    save: "Save",
    cancel: "Cancel",
    skipToContent: "Skip to content",
    languageButton: "Français",
    languageButtonLabel: "Afficher le site en français",
    menu: "Menu",
  },
  nav: {
    home: "Home",
    dashboard: "My space",
    admin: "Admin",
    login: "Log in",
    register: "Join",
    logout: "Log out",
    mainNavigation: "Main navigation",
  },
  footer: {
    tagline: "The innovation club of DAUST.",
    rights: "Student club of DAUST, Dakar American University of Science and Technology.",
  },
  home: {
    title: "Build ideas. Learn together.",
    intro:
      "DAUST IDEA LAB is the student club for innovation and entrepreneurship at DAUST. We turn ideas into projects through workshops, hackathons and teamwork.",
    firstMeetup: "Our first meetup is planned for next semester.",
    ctaJoin: "Create an account",
    ctaDashboard: "Go to my space",
  },
  auth: {
    loginTitle: "Log in",
    registerTitle: "Create your account",
    email: "Email",
    password: "Password",
    passwordHint: "At least 8 characters.",
    firstName: "First name",
    lastName: "Last name",
    loginButton: "Log in",
    registerButton: "Create my account",
    noAccount: "No account yet?",
    haveAccount: "Already have an account?",
    sessionNote: "For your safety, you are logged out after 2 hours without activity.",
  },
  dashboard: {
    title: "Welcome, {name}",
    memberCode: "Your member code",
    comingSoon: "Your events, teams and documents will appear here.",
  },
  admin: {
    title: "Administration",
    members: "Active members",
    admins: "Admins",
    events: "Events",
  },
  notFound: {
    title: "Page not found",
    text: "This page does not exist.",
    back: "Back to the home page",
  },
  // Translations of the error codes sent by the server.
  errors: {
    NETWORK_ERROR: "Cannot reach the server. Check your connection.",
    SERVER_ERROR: "Something went wrong. Please try again.",
    VALIDATION_ERROR: "Please check the highlighted fields.",
    INVALID_CREDENTIALS: "Wrong email or password.",
    ACCOUNT_DISABLED: "This account has been deactivated.",
    EMAIL_TAKEN: "An account already uses this email.",
    TOO_MANY_REQUESTS: "Too many attempts. Please wait a few minutes.",
    NOT_AUTHENTICATED: "Please log in first.",
    FORBIDDEN: "You are not allowed to do this.",
    NOT_FOUND: "Not found.",
  },
  // Translations of the field error codes (details of a VALIDATION_ERROR).
  fieldErrors: {
    REQUIRED: "This field is required.",
    INVALID: "This value is not valid.",
    INVALID_EMAIL: "Enter a valid email address.",
    INVALID_DATE: "Enter a valid date.",
    TOO_SHORT: "This is too short.",
    TOO_LONG: "This is too long.",
    PASSWORD_TOO_SHORT: "The password needs at least 8 characters.",
    EMAIL_TAKEN: "An account already uses this email.",
  },
};
