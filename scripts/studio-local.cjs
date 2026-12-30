// Local authoring session. The key exists only in this process and terminal.
const crypto = require("node:crypto");
process.env.AS_STUDIO_LOCAL = "1";
process.env.STUDIO_KEY = crypto.randomBytes(24).toString("base64url");
require("../server.js");
