const BASE_URL = process.env.BASE_URL || "http://localhost:4173";

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: options.method || "GET",
    headers: {
      "content-type": "application/json",
      ...(options.userId ? { "x-user-id": options.userId } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${options.method || "GET"} ${path} failed: ${payload.error?.message || response.statusText}`);
  }
  return payload;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const stamp = Date.now();
  const email = `casey.${stamp}@example.com`;

  const health = await request("/api/health");
  assert(health.ok, "health check failed");

  const memberLogin = await request("/api/login", {
    method: "POST",
    body: { email: "ava@northstar.local" }
  });
  assert(memberLogin.user.role === "member", "member login failed");

  const matchPayload = await request("/api/matches", { userId: "usr_ava" });
  assert(matchPayload.matches.length > 0, "seed member should have matches");

  const matchSignal = await request(`/api/matches/${matchPayload.matches[0].profile.userId}/action`, {
    method: "POST",
    userId: "usr_ava",
    body: { action: "saved", note: "Smoke test saved match." }
  });
  assert(matchSignal.matchAction.action === "saved", "match action failed");

  const application = await request("/api/apply", {
    method: "POST",
    body: {
      email,
      fullName: "Casey Morgan",
      jobTitle: "Chief of Staff",
      company: "Signal Works",
      industry: "AI",
      city: "New York",
      neighborhood: "NoMad",
      linkedinUrl: "https://linkedin.com/in/casey-morgan",
      reasonForJoining: "Meet high-agency operators and founders over small dinners.",
      interests: ["ai", "operators", "founders"],
      goals: ["meet founders", "meet operators"],
      meetingPrefs: ["small tables"],
      dinnerBudget: "$100-$200",
      dietaryPreferences: ["No restrictions"],
      availability: ["Tue dinner", "Thu dinner"]
    }
  });
  assert(application.user.status === "approved", "new members should enter the app immediately");

  const checkIn = await request("/api/check-ins", {
    method: "POST",
    userId: application.user.id,
    body: {
      priority: "Meet operators who have built invite-only marketplaces.",
      availabilityThisWeek: ["Tue dinner", "Thu dinner"],
      mood: "peer group",
      note: "Smoke test intent."
    }
  });
  assert(checkIn.checkIn.priority, "check-in failed");

  const tableRequest = await request("/api/table-requests", {
    method: "POST",
    userId: application.user.id,
    body: {
      city: "New York",
      format: "operator roundtable",
      goal: "Meet marketplace operators and founders.",
      idealGuests: ["marketplace founders", "growth operators"],
      budget: "$100-$200",
      availability: ["Tue dinner"],
      note: "Smoke test request."
    }
  });
  assert(tableRequest.tableRequest.status === "requested", "table help request failed");

  const referral = await request("/api/referrals", {
    method: "POST",
    userId: application.user.id,
    body: {
      name: "Taylor Signal",
      email: `taylor.${stamp}@example.com`,
      linkedinUrl: "https://linkedin.com/in/taylor-signal",
      note: "Smoke test referral."
    }
  });
  assert(referral.referral.status === "invited", "referral failed");

  const dinner = await request("/api/dinners", {
    method: "POST",
    userId: application.user.id,
    body: {
      title: "Member Hosted Test Table",
      format: "small_table",
      city: "New York",
      neighborhood: "NoMad",
      locationName: "Test Kitchen",
      locationAddress: "1 Test Way, New York, NY",
      scheduledAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      budget: "$100-$200",
      depositAmountCents: 2500,
      capacity: 3,
      topics: ["operators", "ai"],
      restaurantNotes: "Smoke test table.",
      userIds: ["usr_ava", "usr_marcus"]
    }
  });
  assert(dinner.dinner.hostUserId === application.user.id, "member host was not set");

  const avaRsvp = await request(`/api/dinners/${dinner.dinner.id}/rsvp`, {
    method: "POST",
    userId: "usr_ava",
    body: { status: "accepted" }
  });
  assert(avaRsvp.dinner.status === "confirmed", "host plus one accepted guest should confirm the table");

  const message = await request(`/api/dinners/${dinner.dinner.id}/messages`, {
    method: "POST",
    userId: application.user.id,
    body: { body: "Looking forward to meeting everyone." }
  });
  assert(message.message.body, "message failed");

  const completed = await request(`/api/dinners/${dinner.dinner.id}`, {
    method: "PATCH",
    userId: application.user.id,
    body: { status: "completed" }
  });
  assert(completed.dinner.status === "completed", "host should be able to complete the table");

  const feedback = await request(`/api/dinners/${dinner.dinner.id}/feedback`, {
    method: "POST",
    userId: application.user.id,
    body: {
      rating: 5,
      professionalFit: 5,
      socialFit: 4,
      wouldMeetAgain: true,
      safetyConcern: false,
      notes: "Strong table quality."
    }
  });
  assert(feedback.feedback.rating === 5, "feedback failed");

  const report = await request("/api/reports", {
    method: "POST",
    userId: application.user.id,
    body: {
      reportedUserId: "usr_jonah",
      dinnerId: dinner.dinner.id,
      severity: "low",
      reason: "Smoke test report to validate trust tools."
    }
  });
  assert(report.report.status === "open", "report failed");

  console.log("Smoke test passed");
  console.log(`Created member: ${email}`);
  console.log(`Created member-hosted table: ${dinner.dinner.id}`);
}

async function cleanup() {
  await request("/api/admin/smoke-data/cleanup", {
    method: "POST",
    userId: "usr_admin",
    body: {}
  });
}

let failed = false;
main().catch((error) => {
  console.error(error.message);
  failed = true;
}).finally(async () => {
  try {
    await cleanup();
  } catch (error) {
    console.error(`Smoke cleanup failed: ${error.message}`);
    failed = true;
  }
  if (failed) process.exitCode = 1;
});
