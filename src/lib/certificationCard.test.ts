import { describe, expect, it } from "vitest";
import { certificationCardModel } from "@/lib/certificationCard";

describe("certificationCardModel", () => {
  it("offers Take Exam when the trail is untouched", () => {
    expect(
      certificationCardModel({
        tier: "easy",
        trailPercent: 0,
      }),
    ).toMatchObject({
      status: "ready",
      href: "/paths/exam/easy",
      actionLabel: "Take Exam →",
      statusLabel: "SEAL",
    });
  });

  it("offers Continue Trail with live progress after trail or exam work", () => {
    expect(
      certificationCardModel({
        tier: "medium",
        trailPercent: 40,
        exam: { attempts: 0, bestPercent: 0, passed: false },
      }),
    ).toMatchObject({
      status: "in-progress",
      href: "/paths?tier=medium",
      actionLabel: "Continue Trail →",
      statusLabel: "IN PROGRESS",
      detail: "40% · Medium Trail",
    });

    expect(
      certificationCardModel({
        tier: "hard",
        trailPercent: 0,
        exam: { attempts: 1, bestPercent: 62, passed: false },
      }),
    ).toMatchObject({
      status: "in-progress",
      href: "/paths?tier=hard",
      actionLabel: "Continue Trail →",
    });
  });

  it("keeps earned seals linked to the exam for review", () => {
    const model = certificationCardModel({
      tier: "easy",
      trailPercent: 100,
      cert: { earnedAt: "2026-12-27T12:00:00.000Z", percent: 92 },
    });
    expect(model.status).toBe("earned");
    expect(model.href).toBe("/paths/exam/easy");
    expect(model.actionLabel).toBe("Review Exam →");
    expect(model.statusLabel).toBe("CERTIFIED");
    expect(model.detail).toMatch(/Earned at 92%/);
  });
});
