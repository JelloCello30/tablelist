const state = {
  userId: localStorage.getItem("tablelist_user_id") || "",
  data: null,
  view: localStorage.getItem("tablelist_view") || "dashboard",
  adminTab: "applications"
};

const app = document.querySelector("#app");

const money = (cents) => `$${(Number(cents || 0) / 100).toFixed(0)}`;
const fmtDate = (value) => value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "TBD";
const listText = (value) => Array.isArray(value) && value.length ? value.join(", ") : "None";
const tableFormats = [
  { value: "small_table", label: "Small dinner", hint: "3-6 people over dinner" },
  { value: "one_to_one", label: "1:1 meet", hint: "One focused introduction" },
  { value: "salon", label: "Salon", hint: "Discussion-led group" },
  { value: "coffee", label: "Coffee", hint: "Lower-commitment daytime meet" },
  { value: "operator roundtable", label: "Operator roundtable", hint: "Peer problem-solving session" },
  { value: "executive table", label: "Executive table", hint: "Senior leaders and decision makers" }
];
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#039;"
}[char]));

function initials(name) {
  return String(name || "Member")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "M";
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(state.userId ? { "x-user-id": state.userId } : {}),
      ...(options.headers || {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message || "Request failed.");
  }
  return payload;
}

function toast(message) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 3300);
}

async function refresh() {
  state.data = await api("/api/bootstrap");
  if (state.data.me && state.data.me.role !== "member") {
    state.userId = null;
    localStorage.removeItem("tablelist_user_id");
    state.data = await api("/api/bootstrap");
  }
  render();
}

function setView(view) {
  state.view = view;
  localStorage.setItem("tablelist_view", view);
  render();
}

function serializeForm(form) {
  const formData = new FormData(form);
  const payload = {};
  for (const [key, value] of formData.entries()) {
    payload[key] = value;
  }
  for (const key of ["interests", "goals", "meetingPrefs", "dietaryPreferences", "availability", "topics", "idealGuests", "availabilityThisWeek"]) {
    if (payload[key] !== undefined) {
      payload[key] = String(payload[key])
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return payload;
}

function statusPill(status) {
  const normalized = String(status || "unknown");
  const cls = ["approved", "accepted", "attended", "confirmed", "refunded", "authorized", "resolved"].includes(normalized)
    ? "good"
    : ["rejected", "declined", "canceled", "no_show", "forfeited", "open"].includes(normalized)
      ? "bad"
      : "warn";
  return `<span class="pill ${cls}">${escapeHtml(normalized.replaceAll("_", " "))}</span>`;
}

function personLine(profile) {
  if (!profile) return "";
  return `
    <div class="person">
      <div class="avatar">${escapeHtml(initials(profile.fullName))}</div>
      <div>
        <div class="person-name">${escapeHtml(profile.fullName)}</div>
        <div class="tiny">${escapeHtml(profile.jobTitle)} at ${escapeHtml(profile.company)} - ${escapeHtml(profile.industry)}</div>
      </div>
    </div>
  `;
}

function progressBar(value) {
  const safe = Math.max(0, Math.min(100, Number(value || 0)));
  return `<div class="progress"><span style="width: ${safe}%"></span></div>`;
}

function formatInfo(value) {
  const normalized = String(value || "").toLowerCase();
  return tableFormats.find((item) => item.value.toLowerCase() === normalized)
    || { value, label: String(value || "Table").replaceAll("_", " "), hint: "Curated member gathering" };
}

function calendarDay(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return { month: "TBD", day: "--", weekday: "Date" };
  return {
    month: date.toLocaleString([], { month: "short" }),
    day: date.toLocaleString([], { day: "2-digit" }),
    weekday: date.toLocaleString([], { weekday: "short" })
  };
}

function profileByUser(userId) {
  return (state.data?.profiles || []).find((profile) => profile.userId === userId) || (state.data?.profile?.userId === userId ? state.data.profile : null);
}

function latestCheckIn() {
  return (state.data.dailyCheckIns || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
}

function savedProfiles() {
  const savedIds = new Set((state.data.matchActions || []).filter((item) => ["saved", "liked"].includes(item.action)).map((item) => item.targetUserId));
  return (state.data.profiles || []).filter((profile) => savedIds.has(profile.userId));
}

function memberName(userId) {
  return profileByUser(userId)?.fullName || "Member";
}

function activityFeedItems() {
  const dinners = state.data?.dinners || [];
  const items = [];
  dinners.forEach((dinner) => {
    dinner.invites
      .filter((invite) => ["accepted", "attended"].includes(invite.status))
      .slice(0, 2)
      .forEach((invite) => items.push({
        title: `${memberName(invite.userId)} joined ${dinner.title}`,
        meta: `${formatInfo(dinner.format).label} · ${dinner.locationName}`
      }));
    (dinner.messages || []).slice(-1).forEach((message) => items.push({
      title: `${memberName(message.senderId)} posted in ${dinner.title}`,
      meta: message.body
    }));
  });
  (state.data?.dailyCheckIns || []).slice(-4).forEach((checkIn) => items.push({
    title: `${memberName(checkIn.userId)} updated intent`,
    meta: checkIn.priority
  }));
  return items.slice(0, 8);
}

function visibleDemoAccounts() {
  const preferred = new Set([
    "ava@northstar.local",
    "marcus@capital.local",
    "priya@atlas.local",
    "jonah@meridian.local",
    "lina@studio.local",
    "ella@orbit.local",
    "nora@northline.local",
    "tessa@altitude.local"
  ]);
  return (state.data?.demoAccounts || []).filter((account) => preferred.has(account.email));
}

function featureLock(title, body) {
  return `
    <div class="locked-state">
      <span>Locked</span>
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(body)}</p>
      <button class="ghost" data-view="profile" type="button">Review profile</button>
    </div>
  `;
}

function matchActionFor(targetUserId) {
  return (state.data.matchActions || []).find((item) => item.targetUserId === targetUserId);
}

function inviteForDinner(dinner) {
  return dinner.invites.find((invite) => invite.userId === state.data.me.id);
}

function depositForInvite(invite) {
  if (!invite) return null;
  return (state.data.deposits || []).find((deposit) => deposit.dinnerInviteId === invite.id);
}

function dinnerMessages(dinner) {
  const profilesByUser = Object.fromEntries((state.data.profiles || []).map((profile) => [profile.userId, profile]));
  if (state.data.profile) profilesByUser[state.data.profile.userId] = state.data.profile;
  return (dinner.messages || []).slice(-4).map((message) => {
    const sender = profilesByUser[message.senderId];
    return `
      <div class="message-row">
        <span>${escapeHtml(initials(sender?.fullName || "Host"))}</span>
        <div>
          <strong>${escapeHtml(sender?.fullName || "Host")}</strong>
          <p>${escapeHtml(message.body)}</p>
        </div>
      </div>
    `;
  }).join("");
}

function feedbackCard(dinner, myInvite) {
  if (!myInvite) return "";
  const existing = (state.data.feedback || []).find((item) => item.dinnerId === dinner.id);
  const isReady = dinner.status === "completed" || ["attended", "no_show"].includes(myInvite.status);
  return `
    <div class="feedback-card ${isReady ? "" : "muted-card"}">
      <div>
        <strong>${existing ? "Feedback saved" : "Post-meeting feedback"}</strong>
        <p>${isReady ? "Rate table quality and flag anything the host should know." : "This unlocks once the host marks attendance."}</p>
      </div>
      ${isReady ? `
        <form class="form compact-form" data-form="feedback" data-dinner-id="${escapeHtml(dinner.id)}">
          <div class="grid three">
            <div class="field"><label>Rating</label><select name="rating">${[5, 4, 3, 2, 1].map((value) => `<option value="${value}" ${Number(existing?.rating) === value ? "selected" : ""}>${value}</option>`).join("")}</select></div>
            <div class="field"><label>Professional fit</label><select name="professionalFit">${[5, 4, 3, 2, 1].map((value) => `<option value="${value}" ${Number(existing?.professionalFit) === value ? "selected" : ""}>${value}</option>`).join("")}</select></div>
            <div class="field"><label>Meet again?</label><select name="wouldMeetAgain"><option value="true" ${existing?.wouldMeetAgain ? "selected" : ""}>yes</option><option value="false" ${existing && !existing.wouldMeetAgain ? "selected" : ""}>no</option></select></div>
          </div>
          <div class="field"><label>Notes</label><input name="notes" value="${escapeHtml(existing?.notes || "")}" placeholder="What made this table useful?"></div>
          <label class="check-row"><input type="checkbox" name="safetyConcern" value="true" ${existing?.safetyConcern ? "checked" : ""}> Safety concern</label>
          <button class="ghost" type="submit">Save feedback</button>
        </form>
      ` : ""}
    </div>
  `;
}

function tablePlannerForm({ title = "Host a table", subtitle = "Pick guests, choose a time and place, then send invites.", adminMode = false } = {}) {
  const me = state.data.me;
  const profile = state.data.profile || {};
  const members = (state.data.profiles || [])
    .filter((item) => item.accountStatus === "approved" && item.userId !== me.id);
  return `
    <div class="host-planner">
      <div class="host-planner-head">
        <div>
          <span class="eyebrow">${adminMode ? "Plan" : "Create"}</span>
          <h2>${escapeHtml(title)}</h2>
          <p>${escapeHtml(subtitle)}</p>
        </div>
        <div class="host-badge">Member hosted</div>
      </div>
      <form class="form" data-form="create-dinner">
        <div class="grid two">
          <div class="field"><label>Table name</label><input name="title" value="${adminMode ? "Curated Operator Table" : `${profile.fullName?.split(" ")[0] || "Member"}'s Dinner`}"></div>
          <div class="field"><label>Date and time</label><input name="scheduledAt" type="datetime-local"></div>
        </div>
        <div class="grid three">
          <div class="field"><label>Format</label><select name="format">${tableFormats.slice(0, 4).map((item) => `<option value="${escapeHtml(item.value)}">${escapeHtml(item.label)} - ${escapeHtml(item.hint)}</option>`).join("")}</select></div>
          <div class="field"><label>Budget</label><select name="budget"><option>$100-$200</option><option>$50-$100</option><option>$200+</option></select></div>
          <div class="field"><label>Deposit cents</label><input name="depositAmountCents" type="number" min="0" value="2500"></div>
        </div>
        <div class="grid two">
          <div class="field"><label>Location</label><input name="locationName" value="TBD"></div>
          <div class="field"><label>Address</label><input name="locationAddress" placeholder="Optional"></div>
        </div>
        <div class="grid two">
          <div class="field"><label>City</label><input name="city" value="${escapeHtml(profile.city || "New York")}"></div>
          <div class="field"><label>Neighborhood</label><input name="neighborhood" value="${escapeHtml(profile.neighborhood || "")}"></div>
        </div>
        <div class="field"><label>Topics</label><input name="topics" value="${escapeHtml(listText((profile.goals || []).slice(0, 3)) || "founders, operators")}"></div>
        <div class="field"><label>Host note</label><textarea name="restaurantNotes" placeholder="What kind of room are you trying to create?"></textarea></div>
        <div class="invite-section">
          <div>
            <strong>Invite people</strong>
            <span>Choose at least one other member. You are automatically included as host.</span>
          </div>
        </div>
        <div class="member-picker compact-picker">
          ${members.map((member, index) => `
            <label class="member-option">
              <input type="checkbox" name="userIds" value="${escapeHtml(member.userId)}" ${index < (adminMode ? 3 : 2) ? "checked" : ""}>
              <span>${personLine(member)}<small>${escapeHtml(memberSignal(member) || "Available for curated tables")}</small></span>
            </label>
          `).join("")}
        </div>
        <button class="primary" type="submit">${adminMode ? "Create table and send invites" : "Host this table"}</button>
      </form>
    </div>
  `;
}

function tableCalendar(dinners) {
  const upcoming = dinners
    .filter((dinner) => ["proposed", "confirmed"].includes(dinner.status))
    .slice()
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
    .slice(0, 8);
  return `
    <section class="calendar-panel">
      <div class="calendar-head">
        <div>
          <span class="eyebrow">Calendar</span>
          <h2>Upcoming tables</h2>
        </div>
        <span>${upcoming.length} active</span>
      </div>
      ${upcoming.length ? `<div class="calendar-strip">
        ${upcoming.map((dinner) => {
          const date = calendarDay(dinner.scheduledAt);
          const info = formatInfo(dinner.format);
          const mine = inviteForDinner(dinner);
          return `
            <article class="calendar-item">
              <div class="date-tile"><span>${escapeHtml(date.month)}</span><strong>${escapeHtml(date.day)}</strong><small>${escapeHtml(date.weekday)}</small></div>
              <div>
                <strong>${escapeHtml(dinner.title)}</strong>
                <p>${escapeHtml(info.label)} at ${escapeHtml(dinner.locationName || "TBD")}</p>
                <div class="pill-list">${statusPill(dinner.status)}${mine ? statusPill(mine.status) : ""}</div>
              </div>
            </article>
          `;
        }).join("")}
      </div>` : `<div class="empty">No upcoming tables yet. Host one to start the calendar.</div>`}
    </section>
  `;
}

function memberSignal(profile) {
  if (!profile) return "";
  const parts = [
    profile.city,
    profile.availability?.slice(0, 2).join(" / "),
    profile.goals?.slice(0, 2).join(" / ")
  ].filter(Boolean);
  return parts.join(" - ");
}

function currentStep() {
  const data = state.data || {};
  const me = data.me;
  if (!me) return null;
  const invite = (data.dinners || [])
    .flatMap((dinner) => dinner.invites.map((item) => ({ dinner, invite: item })))
    .find((item) => item.invite.userId === me.id && item.invite.status === "invited");
  if (invite) return { label: "RSVP needed", view: "dinners", tone: "bad" };
  if ((data.stats?.profileCompleteness || 0) < 85) return { label: "Complete profile", view: "profile", tone: "warn" };
  if ((data.stats?.matchActions?.saved || 0) < 2) return { label: "Save people", view: "matches", tone: "warn" };
  return { label: "Ready for tables", view: "dashboard", tone: "good" };
}

function workflowSteps() {
  const data = state.data || {};
  const me = data.me || {};
  const pendingInvite = (data.dinners || []).some((dinner) => dinner.invites.some((invite) => invite.userId === me.id && invite.status === "invited"));
  const acceptedInvite = (data.dinners || []).some((dinner) => dinner.invites.some((invite) => invite.userId === me.id && ["accepted", "attended"].includes(invite.status)));
  const hasRequest = (data.tableRequests || []).some((item) => ["requested", "planned", "fulfilled"].includes(item.status));
  const hasHosted = (data.dinners || []).some((dinner) => dinner.hostUserId === me.id);
  return [
    { label: "Profile", view: "profile", done: (data.stats?.profileCompleteness || 0) >= 85, detail: `${data.stats?.profileCompleteness || 0}%` },
    { label: "Discover", view: "matches", done: (data.stats?.matchActions?.saved || 0) >= 2, detail: `${data.stats?.matchActions?.saved || 0} saved` },
    { label: "Host", view: "dinners", done: hasRequest || hasHosted, detail: hasHosted ? "hosting" : hasRequest ? "help sent" : "open" },
    { label: "RSVP", view: "dinners", done: acceptedInvite && !pendingInvite, detail: pendingInvite ? "needed" : acceptedInvite ? "accepted" : "waiting" },
    { label: "Feedback", view: "dinners", done: (data.stats?.feedbackGiven || 0) > 0, detail: `${data.stats?.feedbackGiven || 0} sent` }
  ];
}

function screenHeader(kicker, title, body, action = "") {
  return `
    <div class="screen-head">
      <div>
        <span class="eyebrow">${escapeHtml(kicker)}</span>
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(body)}</p>
      </div>
      ${action}
    </div>
  `;
}

function shell(content) {
  const data = state.data;
  const me = data.me;
  const profile = data.profile;
  const nav = [
    ["dashboard", "Today"],
    ["matches", "Discover"],
    ["dinners", "Tables"],
    ["profile", "You"],
    ["safety", "Trust"],
  ];
  const step = currentStep();
  const demoAccounts = visibleDemoAccounts();
  return `
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark">TL</div>
          <div>
            <p class="brand-title">TableList</p>
            <div class="brand-subtitle">Curated professional dinners</div>
          </div>
        </div>
        <nav class="nav">
          ${nav.map(([id, label]) => `<button class="${state.view === id ? "active" : ""}" data-view="${id}" data-testid="nav-${id}">${label}</button>`).join("")}
        </nav>
        ${step ? `<button class="status-jump ${step.tone}" data-view="${escapeHtml(step.view)}">${escapeHtml(step.label)}</button>` : ""}
          <div class="account">
          <select class="account-switch" data-account-switch>
            ${demoAccounts.map((account) => `<option value="${escapeHtml(account.email)}" ${account.id === me.id ? "selected" : ""}>member: ${escapeHtml(account.email)}</option>`).join("")}
          </select>
          <button class="ghost" data-action="switch-account">Switch</button>
          <button class="ghost" data-action="logout">Sign out</button>
        </div>
      </header>
      <main class="main">${content}</main>
      <nav class="bottom-nav">
        ${nav.map(([id, label]) => `<button class="${state.view === id ? "active" : ""}" data-view="${id}" data-testid="bottom-${id}">${label}</button>`).join("")}
      </nav>
    </div>
  `;
}

function renderLogin() {
  const demoAccounts = visibleDemoAccounts();
  app.innerHTML = `
    <div class="login-wrap">
      <section class="login-visual">
        <div class="brand">
          <div class="brand-mark">TL</div>
          <div>
            <p class="brand-title">TableList</p>
            <div class="brand-subtitle">Business-social matching</div>
          </div>
        </div>
        <div>
          <h1>Host the table you wish existed.</h1>
          <p>Meet sharp professionals through small dinners that members can create, join, and shape themselves.</p>
        </div>
        <div class="tiny">Discover people. Host a table. RSVP. Meet. Close the loop.</div>
      </section>
      <section class="login-panel">
        <div class="panel">
          <div class="panel-body stack">
            <div>
              <h2>Enter TableList</h2>
              <p class="muted">Start as a member, host a table, then switch accounts to test RSVPs.</p>
            </div>
            <div class="test-shortcuts">
              <button class="ghost" data-login-direct="ava@northstar.local" type="button">Test as member</button>
              <button class="primary" data-login-direct="lina@studio.local" type="button">New member</button>
            </div>
            <form class="form" data-form="login">
              <div class="field">
                <label>Email</label>
                <input name="email" value="ava@northstar.local" autocomplete="email">
              </div>
              <button class="primary" type="submit">Sign in</button>
            </form>
            <div class="notice">
              <strong>Demo accounts</strong>
              <div class="pill-list">
                ${demoAccounts.map((account) => `<button class="mini-button" data-login-direct="${escapeHtml(account.email)}" type="button">${escapeHtml(account.email.replace("@", " @ "))}</button>`).join("")}
              </div>
            </div>
            <form class="form" data-form="apply">
              <h3>Apply</h3>
              <div class="grid two">
                <div class="field"><label>Full name</label><input name="fullName" required value="Morgan Lee"></div>
                <div class="field"><label>Work email</label><input name="email" required value="morgan@example.com"></div>
              </div>
              <div class="grid two">
                <div class="field"><label>Role</label><input name="jobTitle" value="Founder"></div>
                <div class="field"><label>Company</label><input name="company" value="Brightline"></div>
              </div>
              <div class="grid two">
                <div class="field"><label>Industry</label><input name="industry" value="Fintech"></div>
                <div class="field"><label>City</label><input name="city" value="New York"></div>
              </div>
              <div class="field"><label>LinkedIn URL</label><input name="linkedinUrl" required value="https://linkedin.com/in/morgan-lee"></div>
              <div class="field"><label>Why join?</label><textarea name="reasonForJoining">I want to meet thoughtful founders, investors, and operators over smaller dinners.</textarea></div>
              <div class="grid two">
                <div class="field"><label>Interests</label><input name="interests" value="fintech, founders, ai"></div>
                <div class="field"><label>Availability</label><input name="availability" value="Tue dinner, Thu dinner"></div>
              </div>
              <button class="ghost" type="submit">Submit application</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  `;
}


function renderProfile() {
  const profile = state.data.profile || {};
  app.innerHTML = shell(`
    <section class="section">
      ${screenHeader("You", "Your member signal", "Your profile powers vetting, matching, table planning, dietary needs, and trust scoring.", "")}
      <div class="card">
        <div class="card-body">
          <form class="form" data-form="profile">
            <div class="grid two">
              <div class="field"><label>Full name</label><input name="fullName" value="${escapeHtml(profile.fullName)}"></div>
              <div class="field"><label>Photo URL</label><input name="photoUrl" value="${escapeHtml(profile.photoUrl)}"></div>
            </div>
            <div class="grid three">
              <div class="field"><label>City</label><input name="city" value="${escapeHtml(profile.city)}"></div>
              <div class="field"><label>Neighborhood</label><input name="neighborhood" value="${escapeHtml(profile.neighborhood)}"></div>
              <div class="field"><label>Dinner budget</label><select name="dinnerBudget">
                ${["$50-$100", "$100-$200", "$200+"].map((item) => `<option ${profile.dinnerBudget === item ? "selected" : ""}>${item}</option>`).join("")}
              </select></div>
            </div>
            <div class="grid three">
              <div class="field"><label>Job title</label><input name="jobTitle" value="${escapeHtml(profile.jobTitle)}"></div>
              <div class="field"><label>Company</label><input name="company" value="${escapeHtml(profile.company)}"></div>
              <div class="field"><label>Industry</label><input name="industry" value="${escapeHtml(profile.industry)}"></div>
            </div>
            <div class="field"><label>LinkedIn URL</label><input name="linkedinUrl" value="${escapeHtml(profile.linkedinUrl)}"></div>
            <div class="field"><label>Bio</label><textarea name="bio">${escapeHtml(profile.bio)}</textarea></div>
            <div class="grid two">
              <div class="field"><label>Interests</label><input name="interests" value="${escapeHtml(listText(profile.interests))}"></div>
              <div class="field"><label>Goals</label><input name="goals" value="${escapeHtml(listText(profile.goals))}"></div>
            </div>
            <div class="grid two">
              <div class="field"><label>Meeting preferences</label><input name="meetingPrefs" value="${escapeHtml(listText(profile.meetingPrefs))}"></div>
              <div class="field"><label>Availability</label><input name="availability" value="${escapeHtml(listText(profile.availability))}"></div>
            </div>
            <div class="field"><label>Dietary preferences</label><input name="dietaryPreferences" value="${escapeHtml(listText(profile.dietaryPreferences))}"></div>
            <button class="primary" type="submit">Save profile</button>
          </form>
        </div>
      </div>
    </section>
  `);
}

function renderSafety() {
  const profiles = state.data.profiles.filter((profile) => profile.userId !== state.data.me.id);
  app.innerHTML = shell(`
    <section class="section">
      ${screenHeader("Trust", "Safety controls", "Report concerns, block members, and review your trust history.", "")}
      <div class="grid two">
        <div class="card">
          <div class="card-body">
            <form class="form" data-form="report">
              <h3>Report a concern</h3>
              <div class="field"><label>Member</label><select name="reportedUserId">${profiles.map((profile) => `<option value="${escapeHtml(profile.userId)}">${escapeHtml(profile.fullName)}</option>`).join("")}</select></div>
              <div class="field"><label>Severity</label><select name="severity"><option>medium</option><option>low</option><option>high</option></select></div>
              <div class="field"><label>Dinner ID</label><input name="dinnerId" placeholder="Optional"></div>
              <div class="field"><label>Reason</label><textarea name="reason" required></textarea></div>
              <button class="danger" type="submit">File report</button>
            </form>
          </div>
        </div>
        <div class="card">
          <div class="card-body stack">
            <form class="form" data-form="block">
              <h3>Block a member</h3>
              <div class="field"><label>Member</label><select name="blockedUserId">${profiles.map((profile) => `<option value="${escapeHtml(profile.userId)}">${escapeHtml(profile.fullName)}</option>`).join("")}</select></div>
              <button class="ghost" type="submit">Block</button>
            </form>
            <h3>Your reports</h3>
            ${state.data.reports.length ? state.data.reports.map((report) => `<div class="bubble">${statusPill(report.status)} <strong>${escapeHtml(report.severity)}</strong><div>${escapeHtml(report.reason)}</div></div>`).join("") : `<div class="empty">No reports filed.</div>`}
            <h3>Your blocks</h3>
            ${state.data.blocks.length ? state.data.blocks.map((block) => `<div class="bubble">${escapeHtml(profiles.find((profile) => profile.userId === block.blockedUserId)?.fullName || block.blockedUserId)}</div>`).join("") : `<div class="empty">No blocks.</div>`}
          </div>
        </div>
      </div>
    </section>
  `);
}


function adminApplications(admin) {
  return `
    <div class="card"><div class="card-body">
      <table class="table">
        <thead><tr><th>Applicant</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${admin.applications.map((appItem) => {
            const profile = admin.profiles.find((item) => item.userId === appItem.userId);
            return `<tr>
              <td>${personLine(profile)}<div class="tiny">${escapeHtml(appItem.linkedinUrl)}</div></td>
              <td>${escapeHtml(appItem.reasonForJoining)}</td>
              <td>${statusPill(appItem.status)}</td>
              <td class="actions">
                <button class="mini-button" data-action="review-application" data-app-id="${escapeHtml(appItem.id)}" data-status="approved">Approve</button>
                <button class="mini-button" data-action="review-application" data-app-id="${escapeHtml(appItem.id)}" data-status="rejected">Reject</button>
              </td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div></div>
  `;
}

function adminMembers(admin) {
  return `
    <div class="grid three">
      ${admin.profiles.filter((profile) => profile.role !== "admin").map((profile) => `
        <div class="card">
          <div class="card-body profile-card">
            ${personLine(profile)}
            <div class="muted">${escapeHtml(profile.bio)}</div>
            <div class="pill-list">
              ${statusPill(profile.accountStatus)}
              <span class="pill">rep ${escapeHtml(profile.reputationScore)}</span>
              <span class="pill ${profile.noShowCount ? "bad" : "good"}">${escapeHtml(profile.noShowCount)} no-shows</span>
              ${(profile.interests || []).slice(0, 4).map((item) => `<span class="pill">${escapeHtml(item)}</span>`).join("")}
            </div>
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function adminCreateDinner(admin) {
  return `
    <div class="setup-flow">
      <div class="card">
        <div class="card-body">
          ${tablePlannerForm({ title: "Plan a hosted table", subtitle: "Admins can still plan tables for the community, but members can host their own too.", adminMode: true })}
        </div>
      </div>
      <div class="card">
        <div class="card-body stack">
          <h3>Restaurant shortlist</h3>
          ${admin.restaurants.map((restaurant) => `<div class="bubble"><strong>${escapeHtml(restaurant.name)}</strong><div class="tiny">${escapeHtml(restaurant.neighborhood)} - ${escapeHtml(restaurant.budget)} - ${escapeHtml(restaurant.noise)} noise</div><div>${escapeHtml(restaurant.notes)}</div></div>`).join("")}
        </div>
      </div>
    </div>
  `;
}

function adminOperations(admin) {
  return `
    <div class="grid">
      ${admin.dinners.map((dinner) => `
        <div class="card">
          <div class="card-body stack">
            <div class="row">
              <div>
                <h3>${escapeHtml(dinner.title)}</h3>
                <div class="muted">${fmtDate(dinner.scheduledAt)} - ${escapeHtml(dinner.locationName)}</div>
              </div>
              <div class="actions">
                ${statusPill(dinner.status)}
                <button class="mini-button" data-action="dinner-status" data-dinner-id="${escapeHtml(dinner.id)}" data-status="confirmed">Confirm</button>
                <button class="mini-button" data-action="dinner-status" data-dinner-id="${escapeHtml(dinner.id)}" data-status="completed">Complete</button>
                <button class="mini-button" data-action="dinner-status" data-dinner-id="${escapeHtml(dinner.id)}" data-status="canceled">Cancel</button>
              </div>
            </div>
            <table class="table">
              <thead><tr><th>Guest</th><th>RSVP</th><th>Deposit</th><th>Attendance</th></tr></thead>
              <tbody>
                ${dinner.invites.map((invite) => {
                  const profile = admin.profiles.find((item) => item.userId === invite.userId);
                  return `<tr>
                    <td>${personLine(profile)}</td>
                    <td>${statusPill(invite.status)}</td>
                    <td>${statusPill(invite.depositStatus)}</td>
                    <td class="actions">
                      <button class="mini-button" data-action="attendance" data-invite-id="${escapeHtml(invite.id)}" data-attendance="attended">Attended</button>
                      <button class="mini-button" data-action="attendance" data-invite-id="${escapeHtml(invite.id)}" data-attendance="no_show">No-show</button>
                    </td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function adminSafety(admin) {
  return `
    <div class="card"><div class="card-body">
      <table class="table">
        <thead><tr><th>Reporter</th><th>Reported</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${admin.reports.length ? admin.reports.map((report) => {
            const reporter = admin.profiles.find((item) => item.userId === report.reporterId);
            const reported = admin.profiles.find((item) => item.userId === report.reportedUserId);
            return `<tr>
              <td>${escapeHtml(reporter?.fullName || report.reporterId)}</td>
              <td>${escapeHtml(reported?.fullName || report.reportedUserId)}</td>
              <td>${escapeHtml(report.reason)}</td>
              <td>${statusPill(report.status)}</td>
              <td class="actions">
                <button class="mini-button" data-action="report-status" data-report-id="${escapeHtml(report.id)}" data-status="reviewing">Reviewing</button>
                <button class="mini-button" data-action="report-status" data-report-id="${escapeHtml(report.id)}" data-status="resolved">Resolve</button>
                <button class="mini-button" data-action="report-status" data-report-id="${escapeHtml(report.id)}" data-status="dismissed">Dismiss</button>
              </td>
            </tr>`;
          }).join("") : `<tr><td colspan="5"><div class="empty">No reports.</div></td></tr>`}
        </tbody>
      </table>
    </div></div>
  `;
}

function adminOutbox(admin) {
  return `
    <div class="card"><div class="card-body">
      <table class="table">
        <thead><tr><th>Created</th><th>User</th><th>Type</th><th>Subject</th><th>Status</th></tr></thead>
        <tbody>
          ${admin.notifications.slice(0, 60).map((note) => {
            const profile = admin.profiles.find((item) => item.userId === note.userId);
            return `<tr>
              <td>${fmtDate(note.createdAt)}</td>
              <td>${escapeHtml(profile?.fullName || note.userId)}</td>
              <td>${escapeHtml(note.type)}</td>
              <td><strong>${escapeHtml(note.subject)}</strong><div class="tiny">${escapeHtml(note.body)}</div></td>
              <td>${statusPill(note.status)}</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div></div>
  `;
}


function renderAdmin() {
  const admin = state.data.admin;
  const tabs = [
    ["applications", "Review"],
    ["members", "Members"],
    ["create", "Plan table"],
    ["intent", "Demand"],
    ["operations", "Run tables"],
    ["safety", "Trust"],
    ["outbox", "Outbox"]
  ];
  const body = {
    applications: adminApplications(admin),
    members: adminMembers(admin),
    create: adminCreateDinner(admin),
    intent: adminIntent(admin),
    operations: adminOperations(admin),
    safety: adminSafety(admin),
    outbox: adminOutbox(admin)
  }[state.adminTab] || adminApplications(admin);
  app.innerHTML = shell(`
    <section class="section">
      ${screenHeader("Admin", "Run the room", "Review applicants, plan tables, manage demand, track RSVP operations, and monitor trust.", "")}
      <div class="grid four">
        ${Object.entries(admin.metrics).map(([key, value]) => `<div class="card"><div class="card-body metric"><span class="muted">${escapeHtml(key.replace(/([A-Z])/g, " $1"))}</span><strong>${value ?? "-"}</strong></div></div>`).join("")}
      </div>
      <div class="tabs">${tabs.map(([id, label]) => `<button class="${state.adminTab === id ? "active" : ""}" data-admin-tab="${id}">${label}</button>`).join("")}</div>
      ${body}
    </section>
  `);
}

function adminIntent(admin) {
  const profileName = (userId) => admin.profiles.find((profile) => profile.userId === userId)?.fullName || userId;
  return `
    <div class="grid two">
      <div class="card">
        <div class="card-body stack">
          <h3>Table requests</h3>
          ${admin.tableRequests.length ? admin.tableRequests.map((request) => `
            <div class="bubble">
              <div class="row"><strong>${escapeHtml(profileName(request.userId))}</strong>${statusPill(request.status)}</div>
              <div>${escapeHtml(request.goal)}</div>
              <div class="pill-list">${(request.idealGuests || []).map((item) => `<span class="pill">${escapeHtml(item)}</span>`).join("")}<span class="pill">${escapeHtml(request.budget)}</span></div>
              <div class="actions">
                <button class="mini-button" data-action="table-request-status" data-request-id="${escapeHtml(request.id)}" data-status="planned">Plan</button>
                <button class="mini-button" data-action="table-request-status" data-request-id="${escapeHtml(request.id)}" data-status="fulfilled">Fulfill</button>
                <button class="mini-button" data-action="table-request-status" data-request-id="${escapeHtml(request.id)}" data-status="declined">Decline</button>
              </div>
            </div>
          `).join("") : `<div class="empty">No table requests yet.</div>`}
        </div>
      </div>
      <div class="card">
        <div class="card-body stack">
          <h3>Member signals</h3>
          ${(admin.dailyCheckIns || []).slice(0, 8).map((item) => `<div class="bubble"><strong>${escapeHtml(profileName(item.userId))}</strong><div>${escapeHtml(item.priority)}</div><div class="tiny">${fmtDate(item.createdAt)} - ${escapeHtml(item.mood)}</div></div>`).join("") || `<div class="empty">No check-ins.</div>`}
          <h3>Match actions</h3>
          ${(admin.matchActions || []).slice(0, 10).map((item) => `<div class="bubble"><strong>${escapeHtml(profileName(item.userId))}</strong> ${escapeHtml(item.action)} <strong>${escapeHtml(profileName(item.targetUserId))}</strong><div class="tiny">${fmtDate(item.updatedAt || item.createdAt)}</div></div>`).join("") || `<div class="empty">No match signals.</div>`}
          <h3>Referrals</h3>
          ${(admin.referrals || []).slice(0, 6).map((item) => `<div class="bubble"><strong>${escapeHtml(item.name || item.email)}</strong><div class="tiny">from ${escapeHtml(profileName(item.userId))} - ${escapeHtml(item.status)}</div><div>${escapeHtml(item.note)}</div></div>`).join("") || `<div class="empty">No referrals.</div>`}
        </div>
      </div>
    </div>
  `;
}

function renderDashboard() {
  const { me, profile, dinners, stats, nextActions, tableRequests, referrals } = state.data;
  const upcoming = dinners.filter((dinner) => ["proposed", "confirmed"].includes(dinner.status));
  const saved = savedProfiles();
  const checkIn = latestCheckIn();
  const activeRequest = (tableRequests || []).find((item) => ["requested", "planned"].includes(item.status));
  const people = (state.data.profiles || []).filter((item) => item.userId !== me.id).slice(0, 3);
  const primaryAction = (nextActions || [])[0] || { title: "Open Discover", body: "Save people you would actually want to meet.", view: "matches" };
  const activeMembers = (state.data.profiles || []).filter((item) => item.userId !== me.id).length;
  const openSeats = upcoming.reduce((total, dinner) => {
    const accepted = dinner.invites.filter((invite) => ["accepted", "attended"].includes(invite.status)).length;
    return total + Math.max(0, Number(dinner.capacity || dinner.invites.length) - accepted);
  }, 0);
  const activity = activityFeedItems();
  return shell(`
    <section class="app-feed">
      ${screenHeader("Today", "TableList is moving", `${activeMembers} members, ${upcoming.length} active tables, ${openSeats} open seats around you.`, `<button class="primary" data-view="${escapeHtml(primaryAction.view)}">Continue</button>`)}
      <div class="feed-stack">
        <article class="feed-card focus-card clean-hero-card traction-hero">
          <div class="row">
            <div>
              <span class="eyebrow">Next</span>
              <h2>${escapeHtml(primaryAction.title)}</h2>
              <p>${escapeHtml(primaryAction.body)}</p>
            </div>
            <button class="primary light-action" data-view="${escapeHtml(primaryAction.view)}">Open</button>
          </div>
          <div class="traction-strip">
            <span><strong>${activeMembers}</strong> members nearby</span>
            <span><strong>${upcoming.length}</strong> live tables</span>
            <span><strong>${saved.length}</strong> saved people</span>
          </div>
        </article>
        <div class="clean-grid top-grid">
          <article class="feed-card">
            <span class="eyebrow">Next table</span>
            <h2>${escapeHtml(upcoming[0]?.title || "No table yet")}</h2>
            <p>${upcoming[0] ? `${fmtDate(upcoming[0].scheduledAt)} at ${upcoming[0].locationName}` : "Host one or save people you want around the table."}</p>
            ${upcoming[0] ? `<div class="pill-list">${statusPill(upcoming[0].status)}${(upcoming[0].topics || []).slice(0, 2).map((topic) => `<span class="pill">${escapeHtml(topic)}</span>`).join("")}</div>` : ""}
            <button class="ghost full-button" data-view="dinners">View tables</button>
          </article>
          <article class="feed-card">
            <span class="eyebrow">Discover</span>
            <h2>People with momentum</h2>
            <p>Review one person at a time and save the people you would actually want to meet.</p>
            <div class="mini-people-strip compact">
              ${people.map((person) => `<div class="mini-person"><div class="avatar">${escapeHtml(initials(person.fullName))}</div><strong>${escapeHtml(person.fullName)}</strong></div>`).join("")}
            </div>
            <button class="ghost full-button" data-view="matches">Open discover</button>
          </article>
        </div>
        <div class="clean-grid top-grid">
          <article class="feed-card">
            <span class="eyebrow">Host</span>
            <h2>${activeRequest ? "Help request active" : "Start a table"}</h2>
            <p>${activeRequest ? escapeHtml(activeRequest.goal) : "Create a dinner, choose the room, and invite the right members."}</p>
            ${activeRequest ? statusPill(activeRequest.status) : ""}
            <button class="primary full-button" data-view="dinners">Host a table</button>
          </article>
          <article class="feed-card activity-card">
            <span class="eyebrow">Live activity</span>
            <h2>Room pulse</h2>
            <div class="activity-list">
              ${activity.map((item) => `<div><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.meta)}</span></div>`).join("") || `<div><strong>No activity yet</strong><span>Host or RSVP to wake the room up.</span></div>`}
            </div>
          </article>
        </div>
        <div class="clean-grid top-grid">
          <article class="feed-card">
            <span class="eyebrow">Intent</span>
            <h2>${escapeHtml(checkIn?.priority || "What do you want this week?")}</h2>
            ${checkIn ? `<p>${escapeHtml(listText(checkIn.availabilityThisWeek))}</p>` : `<p>Set a short signal so future tables fit what you need right now.</p>`}
            <form class="form compact-form" data-form="check-in">
              <div class="field"><label>Weekly intent</label><input name="priority" placeholder="Meet investors, hire leaders, find peers"></div>
              <div class="field"><label>Available</label><input name="availabilityThisWeek" placeholder="Tue dinner, Thu coffee"></div>
              <button class="ghost" type="submit">Save intent</button>
            </form>
          </article>
          <article class="feed-card">
            <span class="eyebrow">Quality</span>
            <h2>${escapeHtml(stats?.momentum || 0)} momentum</h2>
            <p>Your profile, saves, hosted tables, RSVPs, and feedback all help TableList make better rooms.</p>
            ${progressBar(stats?.momentum || 0)}
          </article>
        </div>
        <article class="feed-card subtle-card">
          <div class="row">
            <div>
              <span class="eyebrow">Bring a friend</span>
              <h2>Invite someone excellent</h2>
              <p>Your code is <strong>${escapeHtml(stats?.referralCode || "MEMBER")}</strong>. Add one person who would raise the quality of future tables.</p>
            </div>
            <button class="ghost" data-view="dashboard">Later</button>
          </div>
          <form class="form referral-row" data-form="referral">
            <div class="field"><label>Name</label><input name="name" placeholder="Excellent Person"></div>
            <div class="field"><label>Email</label><input name="email" placeholder="person@company.com"></div>
            <div class="field"><label>Why them?</label><input name="note" placeholder="They make rooms better."></div>
            <button class="ghost" type="submit">Refer</button>
          </form>
          ${referrals?.length ? `<div class="tiny">${referrals.length} referral${referrals.length === 1 ? "" : "s"} sent.</div>` : ""}
        </article>
      </div>
    </section>
  `);
}

async function renderMatches() {
  let matches = [];
  matches = (await api("/api/matches")).matches;
  const saved = savedProfiles();
  app.innerHTML = shell(`
    <section class="swipe-page">
      ${screenHeader("Discover", "People to meet", "Review one person at a time. Save strong fits, like priority intros, pass on poor fits.", `<div class="actions"><span class="pill good">${escapeHtml(state.data.stats?.matchActions?.saved || 0)} saved</span><span class="pill warn">${escapeHtml(state.data.stats?.matchActions?.liked || 0)} liked</span></div>`)}
      <div class="action-legend">
        <span><strong>Pass</strong> hides them</span>
        <span><strong>Save</strong> adds to shortlist</span>
        <span><strong>Like</strong> raises priority</span>
        <span><strong>Intro</strong> requests a connection</span>
      </div>
      ${`
        <div class="swipe-stack">
          ${matches.length ? matches.map((match) => {
            const action = matchActionFor(match.profile.userId);
            return `
            <article class="swipe-card">
              <div class="profile-art">
                <span>${escapeHtml(initials(match.profile.fullName))}</span>
                <div class="score-badge">${match.score}</div>
              </div>
              <div class="swipe-content">
                <div>
                  <h2>${escapeHtml(match.profile.fullName)}</h2>
                  <p>${escapeHtml(match.profile.jobTitle)} at ${escapeHtml(match.profile.company)} - ${escapeHtml(match.profile.industry)}</p>
                </div>
                <p>${escapeHtml(match.profile.bio)}</p>
                <div class="pill-list">
                  ${action ? `<span class="pill good">You ${escapeHtml(action.action)}</span>` : ""}
                  ${match.reasons.map((reason) => `<span class="pill">${escapeHtml(reason)}</span>`).join("")}
                  ${(match.profile.interests || []).slice(0, 4).map((item) => `<span class="pill">${escapeHtml(item)}</span>`).join("")}
                </div>
                <div class="swipe-actions">
                  <button class="round-action pass" data-action="match-action" data-user-id="${escapeHtml(match.profile.userId)}" data-match-action="passed">Pass</button>
                  <button class="round-action save" data-action="match-action" data-user-id="${escapeHtml(match.profile.userId)}" data-match-action="saved">Save</button>
                  <button class="round-action like" data-action="match-action" data-user-id="${escapeHtml(match.profile.userId)}" data-match-action="liked">Like</button>
                  <button class="round-action intro" data-action="request-intro" data-user-id="${escapeHtml(match.profile.userId)}">Ask intro</button>
                </div>
              </div>
            </article>
          `;
            }).join("") : `<div class="empty">No eligible matches found. Add more profile detail or invite more members.</div>`}
        </div>
        <aside class="saved-dock">
          <strong>Saved</strong>
          ${saved.length ? saved.map((person) => `<span>${escapeHtml(initials(person.fullName))}</span>`).join("") : `<small>No saves yet</small>`}
        </aside>
      `}
    </section>
  `);
}

function renderDinners() {
  const dinners = state.data.dinners;
  const profilesByUser = Object.fromEntries(state.data.profiles.map((profile) => [profile.userId, profile]));
  if (state.data.profile) profilesByUser[state.data.profile.userId] = state.data.profile;
  app.innerHTML = shell(`
    <section class="meeting-feed">
      ${screenHeader("Tables", "Host and join tables", "Create your own table, RSVP to invites, prep before you meet, and leave feedback after.", "")}
      ${tableCalendar(dinners)}
      <article class="feed-card">${tablePlannerForm()}</article>
      ${dinners.length ? dinners.map((dinner) => {
        const myInvite = inviteForDinner(dinner);
        const deposit = depositForInvite(myInvite);
        const isHost = dinner.hostUserId === state.data.me.id;
        const hostProfile = profilesByUser[dinner.hostUserId];
        const info = formatInfo(dinner.format);
        const date = calendarDay(dinner.scheduledAt);
        return `
          <article class="meeting-card">
            <div class="meeting-cover">
              <span>${escapeHtml(date.month)} ${escapeHtml(date.day)} - ${escapeHtml(dinner.neighborhood || dinner.city)}</span>
              <strong>${escapeHtml(dinner.locationName)}</strong>
            </div>
            <div class="meeting-body">
              <div class="row">
                <div>
                  <span class="eyebrow">${escapeHtml(info.label)} - ${escapeHtml(dinner.budget)}</span>
                  <h2>${escapeHtml(dinner.title)}</h2>
                  <p>${fmtDate(dinner.scheduledAt)} - ${escapeHtml(dinner.locationAddress || "Location TBD")}</p>
                  <div class="format-note">${escapeHtml(info.hint)}</div>
                  <div class="tiny">Hosted by ${escapeHtml(hostProfile?.fullName || "TableList host")}</div>
                </div>
                ${statusPill(dinner.status)}
              </div>
              ${isHost ? `
                <div class="host-controls">
                  <strong>Host controls</strong>
                  <div class="actions">
                    <button class="mini-button" data-action="dinner-status" data-dinner-id="${escapeHtml(dinner.id)}" data-status="confirmed">Confirm</button>
                    <button class="mini-button" data-action="dinner-status" data-dinner-id="${escapeHtml(dinner.id)}" data-status="completed">Complete</button>
                    <button class="mini-button" data-action="dinner-status" data-dinner-id="${escapeHtml(dinner.id)}" data-status="canceled">Cancel</button>
                  </div>
                </div>
              ` : ""}
              ${myInvite ? `
                <div class="meeting-status-strip">
                  <div><span>Your RSVP</span>${statusPill(myInvite.status)}</div>
                  <div><span>Deposit</span>${statusPill(deposit?.status || myInvite.depositStatus || "not required")}</div>
                  <div><span>Seat</span><strong>${dinner.invites.filter((invite) => ["accepted", "attended"].includes(invite.status)).length}/${escapeHtml(dinner.capacity || dinner.invites.length)}</strong></div>
                </div>
              ` : `<div class="notice">Only invited members can RSVP or chat.</div>`}
              <div class="guest-bubbles">
                ${dinner.invites.map((invite) => {
                  const person = profilesByUser[invite.userId] || (invite.userId === state.data.me.id ? state.data.profile : null);
                  return `<div><span>${escapeHtml(initials(person?.fullName))}</span><small>${escapeHtml(person?.fullName || "Guest")}</small>${statusPill(invite.status)}${isHost ? `<button class="mini-button" data-action="attendance" data-invite-id="${escapeHtml(invite.id)}" data-attendance="attended">Attended</button><button class="mini-button" data-action="attendance" data-invite-id="${escapeHtml(invite.id)}" data-attendance="no_show">No-show</button>` : ""}</div>`;
                }).join("")}
              </div>
              ${myInvite ? `<div class="swipe-actions meeting-actions"><button class="round-action like" data-action="rsvp" data-dinner-id="${escapeHtml(dinner.id)}" data-status="accepted" ${["accepted", "attended"].includes(myInvite.status) ? "disabled" : ""}>Accept</button><button class="round-action pass" data-action="rsvp" data-dinner-id="${escapeHtml(dinner.id)}" data-status="declined" ${myInvite.status === "declined" ? "disabled" : ""}>Decline</button></div>` : ""}
              <div class="prep-strip">${(dinner.prep?.prompts || []).slice(0, 3).map((prompt) => `<div>${escapeHtml(prompt)}</div>`).join("")}</div>
              <div class="message-panel">
                <div class="row"><strong>Table chat</strong><span class="tiny">${(dinner.messages || []).length} message${(dinner.messages || []).length === 1 ? "" : "s"}</span></div>
                ${dinnerMessages(dinner) || `<div class="empty">No chat yet.</div>`}
                ${myInvite ? `<form class="form inline-form" data-form="message" data-dinner-id="${escapeHtml(dinner.id)}"><div class="field"><label>Message</label><input name="body" placeholder="Send a quick note before the meeting"></div><button class="ghost" type="submit">Send</button></form>` : ""}
              </div>
              ${feedbackCard(dinner, myInvite)}
            </div>
          </article>
        `;
      }).join("") : `<div class="empty">No meetings yet.</div>`}
    </section>
  `);
}

function render() {
  if (!state.data?.me) {
    renderLogin();
    return;
  }
  if (state.view === "matches") {
    renderMatches().catch((error) => toast(error.message));
    return;
  }
  if (state.view === "dinners") return renderDinners();
  if (state.view === "profile") return renderProfile();
  if (state.view === "safety") return renderSafety();
  app.innerHTML = renderDashboard();
}

document.addEventListener("click", async (event) => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    setView(viewButton.dataset.view);
    return;
  }
  const adminTab = event.target.closest("[data-admin-tab]");
  if (adminTab) {
    state.adminTab = adminTab.dataset.adminTab;
    renderAdmin();
    return;
  }
  const loginEmail = event.target.closest("[data-login-email]");
  if (loginEmail) {
    document.querySelector('[data-form="login"] input[name="email"]').value = loginEmail.dataset.loginEmail;
    return;
  }
  const directLogin = event.target.closest("[data-login-direct]");
  if (directLogin) {
    try {
      const result = await api("/api/login", { method: "POST", body: JSON.stringify({ email: directLogin.dataset.loginDirect }) });
      state.userId = result.user.id;
      localStorage.setItem("tablelist_user_id", state.userId);
      state.view = "dashboard";
      toast(`Signed in as ${result.user.email}`);
      await refresh();
    } catch (error) {
      toast(error.message);
    }
    return;
  }
  const action = event.target.closest("[data-action]");
  if (!action) return;
  const name = action.dataset.action;
  try {
    if (name === "logout") {
      localStorage.removeItem("tablelist_user_id");
      state.userId = "";
      state.view = "dashboard";
      await refresh();
      return;
    }
    if (name === "switch-account") {
      const email = document.querySelector("[data-account-switch]")?.value;
      if (!email) return;
      const result = await api("/api/login", { method: "POST", body: JSON.stringify({ email }) });
      state.userId = result.user.id;
      localStorage.setItem("tablelist_user_id", state.userId);
      state.view = "dashboard";
      toast(`Switched to ${result.user.email}`);
      await refresh();
      return;
    }
    if (name === "request-intro") {
      await api("/api/intro-requests", { method: "POST", body: JSON.stringify({ targetUserId: action.dataset.userId }) });
      toast("Intro request saved.");
      await refresh();
      return;
    }
    if (name === "match-action") {
      await api(`/api/matches/${action.dataset.userId}/action`, {
        method: "POST",
        body: JSON.stringify({ action: action.dataset.matchAction })
      });
      toast(action.dataset.matchAction === "passed" ? "Passed. The deck moved on." : "Signal saved for curation.");
      await refresh();
      return;
    }
    if (name === "block-user") {
      await api("/api/blocks", { method: "POST", body: JSON.stringify({ blockedUserId: action.dataset.userId }) });
      toast("Member blocked.");
      await refresh();
      return;
    }
    if (name === "rsvp") {
      await api(`/api/dinners/${action.dataset.dinnerId}/rsvp`, { method: "POST", body: JSON.stringify({ status: action.dataset.status }) });
      toast("RSVP saved.");
      await refresh();
      return;
    }
    if (name === "review-application") {
      await api(`/api/admin/applications/${action.dataset.appId}/review`, { method: "POST", body: JSON.stringify({ status: action.dataset.status }) });
      toast("Application updated.");
      await refresh();
      return;
    }
    if (name === "dinner-status") {
      await api(`/api/dinners/${action.dataset.dinnerId}`, { method: "PATCH", body: JSON.stringify({ status: action.dataset.status }) });
      toast("Dinner status updated.");
      await refresh();
      return;
    }
    if (name === "attendance") {
      await api(`/api/admin/invites/${action.dataset.inviteId}/attendance`, { method: "POST", body: JSON.stringify({ attendance: action.dataset.attendance }) });
      toast("Attendance saved.");
      await refresh();
      return;
    }
    if (name === "report-status") {
      await api(`/api/admin/reports/${action.dataset.reportId}/status`, { method: "POST", body: JSON.stringify({ status: action.dataset.status }) });
      toast("Report updated.");
      await refresh();
      return;
    }
    if (name === "table-request-status") {
      await api(`/api/admin/table-requests/${action.dataset.requestId}/status`, { method: "POST", body: JSON.stringify({ status: action.dataset.status }) });
      toast("Table request updated.");
      await refresh();
    }
  } catch (error) {
    toast(error.message);
  }
});

document.addEventListener("submit", async (event) => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  const kind = form.dataset.form;
  const payload = serializeForm(form);
  try {
    if (kind === "login") {
      const result = await api("/api/login", { method: "POST", body: JSON.stringify(payload) });
      state.userId = result.user.id;
      localStorage.setItem("tablelist_user_id", state.userId);
      toast("Signed in.");
      await refresh();
      return;
    }
    if (kind === "apply") {
      const result = await api("/api/apply", { method: "POST", body: JSON.stringify(payload) });
      state.userId = result.user.id;
      localStorage.setItem("tablelist_user_id", state.userId);
      toast("Welcome in. Your table is ready.");
      await refresh();
      return;
    }
    if (kind === "profile") {
      await api("/api/profile", { method: "PATCH", body: JSON.stringify(payload) });
      toast("Profile saved.");
      await refresh();
      return;
    }
    if (kind === "table-request") {
      await api("/api/table-requests", { method: "POST", body: JSON.stringify(payload) });
      toast("Table help request sent.");
      await refresh();
      return;
    }
    if (kind === "referral") {
      await api("/api/referrals", { method: "POST", body: JSON.stringify(payload) });
      toast("Referral added to the invite queue.");
      form.reset();
      await refresh();
      return;
    }
    if (kind === "check-in") {
      await api("/api/check-ins", { method: "POST", body: JSON.stringify(payload) });
      toast("Weekly intent updated.");
      form.reset();
      await refresh();
      return;
    }
    if (kind === "message") {
      await api(`/api/dinners/${form.dataset.dinnerId}/messages`, { method: "POST", body: JSON.stringify(payload) });
      form.reset();
      await refresh();
      return;
    }
    if (kind === "feedback") {
      payload.wouldMeetAgain = payload.wouldMeetAgain === "true";
      payload.safetyConcern = payload.safetyConcern === "true";
      await api(`/api/dinners/${form.dataset.dinnerId}/feedback`, { method: "POST", body: JSON.stringify(payload) });
      toast("Feedback saved.");
      await refresh();
      return;
    }
    if (kind === "report") {
      await api("/api/reports", { method: "POST", body: JSON.stringify(payload) });
      toast("Report filed.");
      await refresh();
      return;
    }
    if (kind === "block") {
      await api("/api/blocks", { method: "POST", body: JSON.stringify(payload) });
      toast("Member blocked.");
      await refresh();
      return;
    }
    if (kind === "create-dinner") {
      const selected = [...form.querySelectorAll('input[name="userIds"]:checked')].map((option) => option.value);
      payload.userIds = selected;
      if (payload.scheduledAt) payload.scheduledAt = new Date(payload.scheduledAt).toISOString();
      payload.depositAmountCents = Number(payload.depositAmountCents || 0);
      payload.capacity = Number(payload.capacity || selected.length);
      await api("/api/dinners", { method: "POST", body: JSON.stringify(payload) });
      toast("Dinner created and invites sent.");
      await refresh();
    }
  } catch (error) {
    toast(error.message);
  }
});

refresh().catch((error) => {
  app.innerHTML = `<div class="main"><div class="empty">${escapeHtml(error.message)}</div></div>`;
});
