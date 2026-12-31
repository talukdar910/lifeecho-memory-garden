import { describe, expect, test } from "bun:test";

import { signupProblem, toDateOnly } from "./signup-rules";

const valid = { fullName: "Amina Rahman", email: "amina@example.com", password: "longenough", dateOfBirth: "1990-05-17", country: "FR" };
const today = new Date("2026-12-31T12:00:00Z");

describe("registration needs full name, email, password, date of birth and country", () => {
  test("a complete registration is accepted", () => {
    expect(signupProblem(valid, today)).toBeNull();
  });
  test("each missing field is refused", () => {
    expect(signupProblem({ ...valid, fullName: "  " }, today)).toBe("Please enter your full name.");
    expect(signupProblem({ ...valid, email: "amina" }, today)).toBe("Please enter a valid email address.");
    expect(signupProblem({ ...valid, password: "short" }, today)).toBe("Passwords need at least 8 characters.");
    expect(signupProblem({ ...valid, dateOfBirth: "" }, today)).toBe("Please enter your date of birth.");
    expect(signupProblem({ ...valid, country: "" }, today)).toBe("Please choose your country.");
  });
  test("a date of birth in the future is refused", () => {
    expect(signupProblem({ ...valid, dateOfBirth: "2027-01-01" }, today)).toBe("Date of birth can't be in the future.");
  });
  test("dates are written as calendar days", () => {
    expect(toDateOnly(new Date(1990, 4, 7))).toBe("1990-05-07");
  });
});
