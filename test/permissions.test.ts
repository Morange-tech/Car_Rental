import "dotenv/config";
import { describe, it, expect } from "vitest";
import { roleRank } from "../src/lib/auth";

/**
 * Role hierarchy — the same ranking used by getStaffUser()/requireStaff()
 * to enforce admin/manager/customer permissions server-side on every
 * administrative route (not by hiding menu items).
 */
describe("role hierarchy", () => {
  it("ranks customer below manager and admin", () => {
    expect(roleRank("customer")).toBeLessThan(roleRank("manager"));
    expect(roleRank("customer")).toBeLessThan(roleRank("admin"));
  });

  it("ranks manager below admin", () => {
    expect(roleRank("manager")).toBeLessThan(roleRank("admin"));
  });

  it("treats legacy staff as manager-equivalent", () => {
    expect(roleRank("staff")).toBe(roleRank("manager"));
  });

  it("denies unknown roles", () => {
    expect(roleRank("hacker")).toBe(0);
    expect(roleRank("")).toBe(0);
  });

  it("satisfies the route gates used across the admin API", () => {
    const needManager = (r: string) => roleRank(r) >= 1;
    const needAdmin = (r: string) => roleRank(r) >= 2;
    expect(needManager("customer")).toBe(false);
    expect(needManager("manager")).toBe(true);
    expect(needManager("admin")).toBe(true);
    expect(needAdmin("manager")).toBe(false);
    expect(needAdmin("staff")).toBe(false);
    expect(needAdmin("admin")).toBe(true);
  });
});
