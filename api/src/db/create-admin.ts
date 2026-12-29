import { hashPassword, passwordSchema } from "../shared/password";
import { emailSchema, phoneSchema } from "../shared/phone";
import { requiredText } from "../shared/validation";
import { db } from "./index";
import { users } from "./schema";

async function main() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;

  await db.insert(users).values({
    name: requiredText("ADMIN_NAME").parse(ADMIN_NAME),
    email: emailSchema.parse(ADMIN_EMAIL),
    phone: phoneSchema.parse(ADMIN_PHONE),
    passwordHash: await hashPassword(passwordSchema.parse(ADMIN_PASSWORD)),
    role: "admin",
  });

  console.log("Admin created");
  await db.$client.end();
}

main().catch((err) => {
  console.error(err.cause ?? err);
  process.exit(1);
});
