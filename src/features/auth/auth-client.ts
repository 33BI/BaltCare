import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields({
      user: {
        phone: { type: "string", required: false },
        preferredLanguage: { type: "string", required: false },
        country: { type: "string", required: false },
      },
    }),
  ],
});
