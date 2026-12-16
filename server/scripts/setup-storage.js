// Creates (or updates) the two Supabase Storage buckets with their rules.
// Run once per Supabase project: npm run storage:setup
// The rules are also checked by our API; here they are a second safety net.
import { BUCKETS, storageClient } from "../src/services/storage.js";

const MB = 1024 * 1024;
const RULES = {
  [BUCKETS.images]: {
    public: true,
    fileSizeLimit: 5 * MB,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
  [BUCKETS.docs]: {
    public: false,
    fileSizeLimit: 10 * MB,
    allowedMimeTypes: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  },
};

const storage = storageClient();
for (const [name, rules] of Object.entries(RULES)) {
  const { data: existing } = await storage.getBucket(name);
  const { error } = existing ? await storage.updateBucket(name, rules) : await storage.createBucket(name, rules);
  if (error) {
    console.error(`${name}: ${error.message}`);
    process.exitCode = 1;
  } else {
    console.log(`${name}: ${existing ? "updated" : "created"} (${rules.public ? "public" : "private"})`);
  }
}
