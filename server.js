const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const PORT = Number(process.env.PORT || 4173);

const MAX_BODY_BYTES = 1024 * 1024;

function now() {
  return new Date().toISOString();
}

function id(prefix) {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

function daysFromNow(days, hour = 19) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

function defaultDb() {
  const createdAt = now();
  return {
    meta: {
      appName: "TableList",
      schemaVersion: 1,
      createdAt,
      updatedAt: createdAt
    },
    users: [
      { id: "usr_admin", email: "admin@tablelist.local", role: "admin", status: "approved", createdAt, lastLoginAt: null },
      { id: "usr_ava", email: "ava@northstar.local", role: "member", status: "approved", createdAt, lastLoginAt: null },
      { id: "usr_marcus", email: "marcus@capital.local", role: "member", status: "approved", createdAt, lastLoginAt: null },
      { id: "usr_priya", email: "priya@atlas.local", role: "member", status: "approved", createdAt, lastLoginAt: null },
      { id: "usr_jonah", email: "jonah@meridian.local", role: "member", status: "approved", createdAt, lastLoginAt: null },
      { id: "usr_lina", email: "lina@studio.local", role: "member", status: "approved", createdAt, lastLoginAt: null }
    ],
    profiles: [
      {
        id: "pro_admin",
        userId: "usr_admin",
        fullName: "Nolan Admin",
        photoUrl: "",
        city: "New York",
        neighborhood: "Flatiron",
        jobTitle: "Community Operator",
        company: "TableList",
        industry: "Community",
        linkedinUrl: "https://linkedin.com/in/tablelist-admin",
        bio: "Runs curated professional dinners and keeps the room thoughtful.",
        interests: ["founders", "venture", "dinners", "marketplaces"],
        goals: ["curate rooms", "build trust"],
        meetingPrefs: ["small tables", "operator-heavy rooms"],
        dinnerBudget: "$100-$200",
        dietaryPreferences: ["No restrictions"],
        availability: ["Tue dinner", "Wed dinner", "Thu dinner"],
        visibility: "admin",
        noShowCount: 0,
        reputationScore: 100,
        createdAt,
        updatedAt: createdAt
      },
      {
        id: "pro_ava",
        userId: "usr_ava",
        fullName: "Ava Chen",
        photoUrl: "",
        city: "New York",
        neighborhood: "SoHo",
        jobTitle: "Founder",
        company: "Northstar AI",
        industry: "AI",
        linkedinUrl: "https://linkedin.com/in/ava-chen",
        bio: "Building workflow tools for finance teams. Loves focused dinners over noisy mixers.",
        interests: ["ai", "enterprise sales", "angel investing", "jazz"],
        goals: ["meet investors", "meet operators", "find design partners"],
        meetingPrefs: ["founder-investor", "small tables"],
        dinnerBudget: "$100-$200",
        dietaryPreferences: ["Vegetarian friendly"],
        availability: ["Tue dinner", "Thu dinner", "Sun brunch"],
        visibility: "members",
        noShowCount: 0,
        reputationScore: 98,
        createdAt,
        updatedAt: createdAt
      },
      {
        id: "pro_marcus",
        userId: "usr_marcus",
        fullName: "Marcus Reed",
        photoUrl: "",
        city: "New York",
        neighborhood: "West Village",
        jobTitle: "Partner",
        company: "Harbor Capital",
        industry: "Venture Capital",
        linkedinUrl: "https://linkedin.com/in/marcus-reed",
        bio: "Early-stage investor focused on data, infrastructure, and thoughtful founders.",
        interests: ["venture", "infrastructure", "wine", "public markets"],
        goals: ["meet founders", "meet execs", "source ideas"],
        meetingPrefs: ["founder-investor", "salon"],
        dinnerBudget: "$200+",
        dietaryPreferences: ["No shellfish"],
        availability: ["Tue dinner", "Wed dinner", "Fri dinner"],
        visibility: "members",
        noShowCount: 0,
        reputationScore: 96,
        createdAt,
        updatedAt: createdAt
      },
      {
        id: "pro_priya",
        userId: "usr_priya",
        fullName: "Priya Shah",
        photoUrl: "",
        city: "New York",
        neighborhood: "Tribeca",
        jobTitle: "VP Product",
        company: "Atlas Health",
        industry: "Health Tech",
        linkedinUrl: "https://linkedin.com/in/priya-shah",
        bio: "Product leader scaling regulated health products from messy zero to repeatable systems.",
        interests: ["health tech", "product strategy", "design", "restaurants"],
        goals: ["meet operators", "hire leaders", "compare scaling notes"],
        meetingPrefs: ["operator-heavy rooms", "small tables"],
        dinnerBudget: "$100-$200",
        dietaryPreferences: ["Gluten light"],
        availability: ["Wed dinner", "Thu dinner", "Sat lunch"],
        visibility: "members",
        noShowCount: 0,
        reputationScore: 99,
        createdAt,
        updatedAt: createdAt
      },
      {
        id: "pro_jonah",
        userId: "usr_jonah",
        fullName: "Jonah Brooks",
        photoUrl: "",
        city: "New York",
        neighborhood: "Chelsea",
        jobTitle: "Managing Director",
        company: "Meridian Bank",
        industry: "Finance",
        linkedinUrl: "https://linkedin.com/in/jonah-brooks",
        bio: "Finance executive interested in fintech, private credit, and high-trust professional circles.",
        interests: ["finance", "fintech", "private credit", "running"],
        goals: ["meet founders", "meet investors", "expand peer network"],
        meetingPrefs: ["executive table", "small tables"],
        dinnerBudget: "$200+",
        dietaryPreferences: ["No restrictions"],
        availability: ["Tue dinner", "Fri dinner"],
        visibility: "members",
        noShowCount: 0,
        reputationScore: 94,
        createdAt,
        updatedAt: createdAt
      },
      {
        id: "pro_lina",
        userId: "usr_lina",
        fullName: "Lina Park",
        photoUrl: "",
        city: "New York",
        neighborhood: "Lower East Side",
        jobTitle: "Creative Director",
        company: "Studio Forma",
        industry: "Design",
        linkedinUrl: "https://linkedin.com/in/lina-park",
        bio: "Brand and product design leader helping technical teams look as sharp as they are.",
        interests: ["design", "consumer brands", "founders", "food"],
        goals: ["meet founders", "meet operators"],
        meetingPrefs: ["creative-founder", "small tables"],
        dinnerBudget: "$100-$200",
        dietaryPreferences: ["Pescatarian"],
        availability: ["Thu dinner", "Sat lunch"],
        visibility: "members",
        noShowCount: 0,
        reputationScore: 100,
        createdAt,
        updatedAt: createdAt
      }
    ],
    applications: [
      { id: "app_ava", userId: "usr_ava", status: "approved", linkedinUrl: "https://linkedin.com/in/ava-chen", reasonForJoining: "Meet investors and thoughtful operators.", referralCode: "FOUNDERS50", reviewedBy: "usr_admin", reviewedAt: createdAt, createdAt },
      { id: "app_marcus", userId: "usr_marcus", status: "approved", linkedinUrl: "https://linkedin.com/in/marcus-reed", reasonForJoining: "Source ideas and meet founders outside pitch rooms.", referralCode: "VC50", reviewedBy: "usr_admin", reviewedAt: createdAt, createdAt },
      { id: "app_priya", userId: "usr_priya", status: "approved", linkedinUrl: "https://linkedin.com/in/priya-shah", reasonForJoining: "Find a peer group for scaling health products.", referralCode: "OPS50", reviewedBy: "usr_admin", reviewedAt: createdAt, createdAt },
      { id: "app_jonah", userId: "usr_jonah", status: "approved", linkedinUrl: "https://linkedin.com/in/jonah-brooks", reasonForJoining: "Meet fintech founders and finance leaders.", referralCode: "FIN50", reviewedBy: "usr_admin", reviewedAt: createdAt, createdAt },
      { id: "app_lina", userId: "usr_lina", status: "approved", linkedinUrl: "https://linkedin.com/in/lina-park", reasonForJoining: "Meet founders who care about brand and product craft.", referralCode: "DESIGN50", reviewedBy: null, reviewedAt: createdAt, createdAt }
    ],
    dinners: [
      {
        id: "din_founder_capital",
        title: "Founder and Capital Table",
        format: "small_table",
        city: "New York",
        neighborhood: "SoHo",
        locationName: "Loring Place",
        locationAddress: "21 W 8th St, New York, NY",
        scheduledAt: daysFromNow(5),
        budget: "$100-$200",
        depositAmountCents: 2500,
        status: "proposed",
        hostUserId: "usr_ava",
        capacity: 4,
        topics: ["AI workflows", "enterprise sales", "capital strategy"],
        restaurantNotes: "Quiet enough for a real conversation. Vegetarian options available.",
        createdBy: "usr_ava",
        createdAt,
        updatedAt: createdAt
      }
    ],
    dinnerInvites: [
      { id: "inv_ava_seed", dinnerId: "din_founder_capital", userId: "usr_ava", status: "accepted", depositStatus: "authorized", respondedAt: createdAt, attended: null, createdAt, updatedAt: createdAt },
      { id: "inv_marcus_seed", dinnerId: "din_founder_capital", userId: "usr_marcus", status: "invited", depositStatus: "requested", respondedAt: null, attended: null, createdAt, updatedAt: createdAt },
      { id: "inv_priya_seed", dinnerId: "din_founder_capital", userId: "usr_priya", status: "invited", depositStatus: "requested", respondedAt: null, attended: null, createdAt, updatedAt: createdAt }
    ],
    deposits: [
      { id: "dep_ava_seed", dinnerInviteId: "inv_ava_seed", userId: "usr_ava", dinnerId: "din_founder_capital", amountCents: 2500, currency: "USD", status: "authorized", createdAt, updatedAt: createdAt },
      { id: "dep_marcus_seed", dinnerInviteId: "inv_marcus_seed", userId: "usr_marcus", dinnerId: "din_founder_capital", amountCents: 2500, currency: "USD", status: "requested", createdAt, updatedAt: createdAt },
      { id: "dep_priya_seed", dinnerInviteId: "inv_priya_seed", userId: "usr_priya", dinnerId: "din_founder_capital", amountCents: 2500, currency: "USD", status: "requested", createdAt, updatedAt: createdAt }
    ],
    messages: [
      { id: "msg_seed_1", dinnerId: "din_founder_capital", senderId: "usr_ava", body: "Welcome. I am hosting this table. Please RSVP so we can confirm the room.", createdAt }
    ],
    feedback: [],
    matchActions: [
      { id: "ma_seed_1", userId: "usr_ava", targetUserId: "usr_marcus", action: "saved", note: "Useful investor fit for enterprise AI.", createdAt, updatedAt: createdAt },
      { id: "ma_seed_2", userId: "usr_priya", targetUserId: "usr_ava", action: "liked", note: "Good operator/founder table pairing.", createdAt, updatedAt: createdAt }
    ],
    tableRequests: [
      {
        id: "tr_seed_1",
        userId: "usr_jonah",
        status: "requested",
        city: "New York",
        format: "executive table",
        goal: "Meet fintech founders and investors thinking about private credit.",
        idealGuests: ["fintech founders", "venture investors", "finance operators"],
        budget: "$200+",
        availability: ["Tue dinner", "Fri dinner"],
        note: "Prefer a quieter restaurant where people can actually compare notes.",
        createdAt,
        updatedAt: createdAt
      }
    ],
    referrals: [],
    dailyCheckIns: [
      {
        id: "ci_seed_1",
        userId: "usr_ava",
        priority: "Meet two investors who understand enterprise sales.",
        availabilityThisWeek: ["Tue dinner", "Thu dinner"],
        mood: "fundraising",
        note: "Would trade notes with another founder too.",
        createdAt
      }
    ],
    reports: [],
    blocks: [],
    introRequests: [],
    notifications: [
      { id: "not_seed_1", userId: "usr_ava", type: "dinner_invite", subject: "New dinner invite", body: "You have been invited to Founder and Capital Table.", status: "queued", createdAt },
      { id: "not_seed_2", userId: "usr_marcus", type: "dinner_invite", subject: "New dinner invite", body: "You have been invited to Founder and Capital Table.", status: "queued", createdAt },
      { id: "not_seed_3", userId: "usr_priya", type: "dinner_invite", subject: "New dinner invite", body: "You have been invited to Founder and Capital Table.", status: "queued", createdAt }
    ],
    promptPacks: [
      { id: "pp_founder", title: "Founder table", prompts: ["What constraint is secretly shaping your company?", "Which customer conversation changed your roadmap?", "What would you hire for if the perfect person appeared tomorrow?"] },
      { id: "pp_capital", title: "Capital table", prompts: ["What market feels obvious but still underbuilt?", "What makes a founder unusually credible to you?", "Where are you seeing fake consensus?"] },
      { id: "pp_operator", title: "Operator table", prompts: ["What process finally started working after you simplified it?", "Which metric do you trust less than everyone else does?", "What would you rebuild if you had one quiet week?"] },
      { id: "pp_creative", title: "Creative table", prompts: ["Which brand feels inevitable right now?", "What should technical founders stop saying about design?", "Where does taste create actual business leverage?"] }
    ],
    restaurants: [
      { id: "res_loring", city: "New York", neighborhood: "SoHo", name: "Loring Place", budget: "$100-$200", noise: "moderate", privateRoom: false, dietary: ["vegetarian", "gluten light"], notes: "Reliable for founder tables." },
      { id: "res_ci_siamo", city: "New York", neighborhood: "Hudson Yards", name: "Ci Siamo", budget: "$200+", noise: "moderate", privateRoom: true, dietary: ["vegetarian"], notes: "Good for executive and investor dinners." },
      { id: "res_jupiter", city: "New York", neighborhood: "Rockefeller Center", name: "Jupiter", budget: "$100-$200", noise: "low", privateRoom: false, dietary: ["pescatarian"], notes: "Easy for Midtown finance and media." },
      { id: "res_atla", city: "New York", neighborhood: "NoHo", name: "ATLA", budget: "$50-$100", noise: "moderate", privateRoom: false, dietary: ["vegetarian", "gluten light"], notes: "Useful for lighter breakfast or lunch meetings." }
    ]
  };
}

function ensureDbFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb(), null, 2));
  }
}

function ensureTractionSeed(db) {
  const createdAt = now();
  const members = [
    ["usr_ella", "ella@orbit.local", "Ella Wright", "Founder", "Orbit Labs", "Climate Tech", "Williamsburg", "Building software for grid operators and looking for commercial partners.", ["climate", "enterprise sales", "energy"], ["meet operators", "meet investors"], "$100-$200", ["Tue dinner", "Wed coffee"], 97],
    ["usr_diego", "diego@sumac.local", "Diego Alvarez", "Head of Growth", "Sumac", "Consumer", "NoHo", "Scaled two consumer marketplaces and likes comparing acquisition loops.", ["marketplaces", "growth", "brand"], ["meet founders", "compare growth notes"], "$100-$200", ["Thu dinner", "Fri coffee"], 95],
    ["usr_nora", "nora@northline.local", "Nora Kim", "Principal", "Northline Ventures", "Venture Capital", "Flatiron", "Invests in applied AI, infrastructure, and unusual distribution advantages.", ["ai", "infrastructure", "venture"], ["meet founders", "source ideas"], "$200+", ["Tue dinner", "Thu dinner"], 98],
    ["usr_sam", "sam@cobalt.local", "Samir Patel", "COO", "Cobalt Robotics", "Robotics", "Dumbo", "Operator focused on field teams, hardware margins, and getting launches unstuck.", ["robotics", "ops", "supply chain"], ["meet operators", "hire leaders"], "$100-$200", ["Wed dinner", "Sat lunch"], 96],
    ["usr_maya", "maya@kindred.local", "Maya Brooks", "VP People", "Kindred", "Health Tech", "Park Slope", "Builds executive teams for regulated health companies.", ["hiring", "health tech", "leadership"], ["hire leaders", "meet founders"], "$100-$200", ["Tue coffee", "Thu dinner"], 99],
    ["usr_owen", "owen@ledger.local", "Owen Blake", "Product Lead", "LedgerFlow", "Fintech", "Chelsea", "Ships finance workflows for mid-market teams and loves crisp product debates.", ["fintech", "product", "finance"], ["meet operators", "find design partners"], "$100-$200", ["Wed dinner", "Fri dinner"], 94],
    ["usr_rhea", "rhea@signal.local", "Rhea Mehta", "Partner", "Signal Peak", "Private Equity", "Tribeca", "Works with vertical software teams on pricing, org design, and GTM discipline.", ["private equity", "pricing", "vertical software"], ["meet execs", "source ideas"], "$200+", ["Thu dinner", "Sun brunch"], 97],
    ["usr_caleb", "caleb@forge.local", "Caleb Ross", "Design Founder", "Forge Studio", "Design", "Lower East Side", "Helps technical founders turn credibility into taste and brand systems.", ["design", "brand", "founders"], ["meet founders", "creative-founder"], "$100-$200", ["Sat lunch", "Thu dinner"], 96],
    ["usr_tessa", "tessa@altitude.local", "Tessa Grant", "GM", "Altitude", "Enterprise SaaS", "West Village", "Runs a $40M SaaS business unit and likes practical operator rooms.", ["enterprise", "sales", "ops"], ["meet operators", "compare scaling notes"], "$200+", ["Tue dinner", "Wed dinner"], 98],
    ["usr_hugo", "hugo@atlasfund.local", "Hugo Laurent", "Angel Investor", "Atlas Fund", "AI", "SoHo", "Former founder backing AI-native workflow companies at pre-seed.", ["ai", "angel investing", "workflow"], ["meet founders", "meet investors"], "$100-$200", ["Fri dinner", "Sun brunch"], 95],
    ["usr_zoe", "zoe@studio9.local", "Zoe Tan", "Brand Lead", "Studio Nine", "Consumer Brands", "Greenwich Village", "Builds launch narratives for consumer and AI products that need trust fast.", ["consumer brands", "launches", "storytelling"], ["meet founders", "meet operators"], "$100-$200", ["Thu dinner", "Sat lunch"], 97],
    ["usr_ben", "ben@meridianops.local", "Ben Wallace", "Revenue Lead", "Meridian Ops", "B2B SaaS", "Gramercy", "Turns messy founder-led sales into repeatable enterprise pipeline.", ["enterprise sales", "gtm", "sales"], ["meet founders", "hire leaders"], "$100-$200", ["Tue dinner", "Fri coffee"], 94]
  ];

  members.forEach(([userId, email, fullName, jobTitle, company, industry, neighborhood, bio, interests, goals, dinnerBudget, availability, reputationScore]) => {
    if (!db.users.some((user) => user.id === userId)) {
      db.users.push({ id: userId, email, role: "member", status: "approved", createdAt, lastLoginAt: null });
    }
    if (!db.profiles.some((profile) => profile.userId === userId)) {
      db.profiles.push({
        id: `pro_${userId.replace("usr_", "")}`,
        userId,
        fullName,
        photoUrl: "",
        city: "New York",
        neighborhood,
        jobTitle,
        company,
        industry,
        linkedinUrl: `https://linkedin.com/in/${fullName.toLowerCase().replace(/\s+/g, "-")}`,
        bio,
        interests,
        goals,
        meetingPrefs: ["small tables", goals[0] || "meet operators"],
        dinnerBudget,
        dietaryPreferences: ["No restrictions"],
        availability,
        visibility: "members",
        noShowCount: 0,
        reputationScore,
        createdAt,
        updatedAt: createdAt
      });
    }
    if (!db.applications.some((application) => application.userId === userId)) {
      db.applications.push({ id: `app_${userId.replace("usr_", "")}`, userId, status: "approved", linkedinUrl: `https://linkedin.com/in/${fullName.toLowerCase().replace(/\s+/g, "-")}`, reasonForJoining: "Referred by a trusted member.", referralCode: "TRACTION", reviewedBy: null, reviewedAt: createdAt, createdAt });
    }
  });

  const dinners = [
    ["din_ai_revenue", "AI Revenue Dinner", "small_table", "usr_tessa", 2, "confirmed", "Ci Siamo", "Hudson Yards", "$200+", ["enterprise sales", "ai workflows", "pricing"], ["usr_ava", "usr_ben", "usr_nora", "usr_hugo"]],
    ["din_climate_capital", "Climate Capital Table", "salon", "usr_ella", 4, "proposed", "Loring Place", "SoHo", "$100-$200", ["climate", "capital", "enterprise buyers"], ["usr_marcus", "usr_sam", "usr_rhea", "usr_priya"]],
    ["din_design_founders", "Taste and Technical Founders", "small_table", "usr_lina", 6, "confirmed", "ATLA", "NoHo", "$100-$200", ["brand", "product craft", "consumer"], ["usr_caleb", "usr_zoe", "usr_diego", "usr_ava"]],
    ["din_operator_breakfast", "Operator Breakfast", "coffee", "usr_maya", 1, "completed", "Jupiter", "Rockefeller Center", "$50-$100", ["hiring", "ops", "leadership"], ["usr_priya", "usr_sam", "usr_tessa"]],
    ["din_fintech_credit", "Fintech and Credit Room", "executive table", "usr_jonah", 8, "proposed", "Ci Siamo", "Hudson Yards", "$200+", ["fintech", "private credit", "banking"], ["usr_owen", "usr_rhea", "usr_marcus", "usr_nora"]]
  ];

  dinners.forEach(([dinnerId, title, format, hostUserId, dayOffset, status, locationName, neighborhood, budget, topics, guests]) => {
    if (!db.dinners.some((dinner) => dinner.id === dinnerId)) {
      db.dinners.push({
        id: dinnerId,
        title,
        format,
        city: "New York",
        neighborhood,
        locationName,
        locationAddress: `${10 + dayOffset} ${neighborhood} Ave, New York, NY`,
        scheduledAt: daysFromNow(dayOffset),
        budget,
        depositAmountCents: budget === "$200+" ? 5000 : 2500,
        status,
        hostUserId,
        capacity: guests.length + 1,
        topics,
        restaurantNotes: "Seeded traction table with active member RSVPs and chat.",
        createdBy: hostUserId,
        createdAt,
        updatedAt: createdAt
      });
    }
    const participants = [hostUserId, ...guests];
    participants.forEach((userId, index) => {
      const inviteId = `inv_${dinnerId}_${userId}`;
      if (!db.dinnerInvites.some((invite) => invite.id === inviteId)) {
        const accepted = index === 0 || index % 3 !== 0 || status === "completed";
        db.dinnerInvites.push({ id: inviteId, dinnerId, userId, status: status === "completed" ? "attended" : accepted ? "accepted" : "invited", depositStatus: accepted ? "authorized" : "requested", respondedAt: accepted ? createdAt : null, attended: status === "completed" ? true : null, createdAt, updatedAt: createdAt });
      }
      const depositId = `dep_${dinnerId}_${userId}`;
      if (!db.deposits.some((deposit) => deposit.id === depositId)) {
        db.deposits.push({ id: depositId, dinnerInviteId: inviteId, userId, dinnerId, amountCents: budget === "$200+" ? 5000 : 2500, currency: "USD", status: index === 0 || index % 3 !== 0 ? "authorized" : "requested", createdAt, updatedAt: createdAt });
      }
    });
    if (!db.messages.some((message) => message.id === `msg_${dinnerId}_1`)) {
      db.messages.push({ id: `msg_${dinnerId}_1`, dinnerId, senderId: hostUserId, body: "Excited for this one. I added a few prompts so the table has shape without feeling formal.", createdAt });
      db.messages.push({ id: `msg_${dinnerId}_2`, dinnerId, senderId: guests[0], body: "This guest mix looks strong. Happy to compare notes before the dinner.", createdAt });
    }
  });

  const actions = [
    ["ma_ava_nora", "usr_ava", "usr_nora", "liked", "Investor with applied AI taste."],
    ["ma_ava_ben", "usr_ava", "usr_ben", "saved", "Relevant enterprise sales operator."],
    ["ma_marcus_ella", "usr_marcus", "usr_ella", "liked", "Climate founder worth meeting."],
    ["ma_lina_caleb", "usr_lina", "usr_caleb", "saved", "Design founder fit."],
    ["ma_jonah_owen", "usr_jonah", "usr_owen", "saved", "Fintech product overlap."]
  ];
  actions.forEach(([idValue, userId, targetUserId, action, note]) => {
    if (!db.matchActions.some((item) => item.id === idValue)) db.matchActions.push({ id: idValue, userId, targetUserId, action, note, createdAt, updatedAt: createdAt });
  });

  const checkIns = [
    ["ci_ella", "usr_ella", "Find capital partners who understand slow enterprise cycles.", "fundraising"],
    ["ci_tessa", "usr_tessa", "Meet founders who need enterprise revenue discipline.", "peer group"],
    ["ci_lina", "usr_lina", "Meet founders with taste and technical ambition.", "partnerships"],
    ["ci_jonah", "usr_jonah", "Compare fintech credit notes with operators.", "source ideas"]
  ];
  checkIns.forEach(([idValue, userId, priority, mood]) => {
    if (!db.dailyCheckIns.some((item) => item.id === idValue)) db.dailyCheckIns.push({ id: idValue, userId, priority, availabilityThisWeek: ["Tue dinner", "Thu dinner"], mood, note: "Seeded activity signal.", createdAt });
  });
}

function migrateDb(db) {
  const emptyArrays = ["users", "profiles", "applications", "dinners", "dinnerInvites", "deposits", "messages", "feedback", "matchActions", "tableRequests", "referrals", "dailyCheckIns", "reports", "blocks", "introRequests", "notifications", "promptPacks", "restaurants"];
  for (const key of emptyArrays) {
    if (!Array.isArray(db[key])) db[key] = [];
  }
  const lina = db.users.find((user) => user.email === "lina@studio.local");
  if (lina) lina.status = "approved";
  const linaApplication = db.applications.find((application) => application.userId === "usr_lina");
  if (linaApplication) {
    linaApplication.status = "approved";
    linaApplication.reviewedAt = linaApplication.reviewedAt || now();
  }
  const seedDinner = db.dinners.find((dinner) => dinner.id === "din_founder_capital");
  if (seedDinner && seedDinner.hostUserId === "usr_admin") {
    seedDinner.hostUserId = "usr_ava";
    seedDinner.createdBy = "usr_ava";
  }
  db.dinners.forEach((dinner) => {
    if (dinner.hostUserId === "usr_admin") dinner.hostUserId = "usr_ava";
    if (dinner.createdBy === "usr_admin") dinner.createdBy = "usr_ava";
  });
  const seedInvite = db.dinnerInvites.find((invite) => invite.id === "inv_ava_seed");
  if (seedInvite && seedInvite.status === "invited") {
    seedInvite.status = "accepted";
    seedInvite.depositStatus = "authorized";
    seedInvite.respondedAt = seedInvite.respondedAt || now();
  }
  const seedDeposit = db.deposits.find((deposit) => deposit.id === "dep_ava_seed");
  if (seedDeposit && seedDeposit.status === "requested") seedDeposit.status = "authorized";
  const seedMessage = db.messages.find((message) => message.id === "msg_seed_1");
  if (seedMessage && seedMessage.senderId === "usr_admin") {
    seedMessage.senderId = "usr_ava";
    seedMessage.body = "Welcome. I am hosting this table. Please RSVP so we can confirm the room.";
  }
  db.messages.forEach((message) => {
    if (message.senderId === "usr_admin") {
      message.senderId = "usr_ava";
      if (/Welcome\. Please RSVP/.test(message.body || "")) {
        message.body = "Welcome. I am hosting this table. Please RSVP so we can confirm the room.";
      }
    }
  });
  if (!db.promptPacks.length) {
    db.promptPacks = defaultDb().promptPacks;
  }
  ensureTractionSeed(db);
  if (!db.meta) db.meta = { appName: "TableList", schemaVersion: 1, createdAt: now(), updatedAt: now() };
  return db;
}

function loadDb() {
  ensureDbFile();
  return migrateDb(JSON.parse(fs.readFileSync(DB_FILE, "utf8")));
}

let db = loadDb();

function saveDb() {
  db.meta.updatedAt = now();
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

function cleanupSmokeData() {
  const smokeUserIds = new Set(db.users
    .filter((user) => /^casey\.\d+@example\.com$/i.test(user.email))
    .map((user) => user.id));
  const smokeDinnerIds = new Set(db.dinners
    .filter((dinner) => /^Smoke Test/i.test(dinner.title) || /^Member Hosted Test Table/i.test(dinner.title))
    .map((dinner) => dinner.id));
  const smokeInviteIds = new Set(db.dinnerInvites
    .filter((invite) => smokeDinnerIds.has(invite.dinnerId) || smokeUserIds.has(invite.userId))
    .map((invite) => invite.id));
  const before = Object.fromEntries(Object.entries(db).filter(([, value]) => Array.isArray(value)).map(([key, value]) => [key, value.length]));
  db.users = db.users.filter((user) => !smokeUserIds.has(user.id));
  db.profiles = db.profiles.filter((profile) => !smokeUserIds.has(profile.userId));
  db.applications = db.applications.filter((application) => !smokeUserIds.has(application.userId));
  db.dinners = db.dinners.filter((dinner) => !smokeDinnerIds.has(dinner.id));
  db.dinnerInvites = db.dinnerInvites.filter((invite) => !smokeDinnerIds.has(invite.dinnerId) && !smokeUserIds.has(invite.userId));
  db.deposits = db.deposits.filter((deposit) => !smokeDinnerIds.has(deposit.dinnerId) && !smokeUserIds.has(deposit.userId) && !smokeInviteIds.has(deposit.dinnerInviteId));
  db.messages = db.messages.filter((message) => !smokeDinnerIds.has(message.dinnerId) && !smokeUserIds.has(message.senderId));
  db.feedback = db.feedback.filter((feedback) => !smokeDinnerIds.has(feedback.dinnerId) && !smokeUserIds.has(feedback.reviewerId));
  db.matchActions = db.matchActions.filter((action) => !smokeUserIds.has(action.userId) && !smokeUserIds.has(action.targetUserId));
  db.tableRequests = db.tableRequests.filter((request) => !smokeUserIds.has(request.userId));
  db.referrals = db.referrals.filter((referral) => !smokeUserIds.has(referral.userId) && !/^taylor\.\d+@example\.com$/i.test(referral.email || ""));
  db.dailyCheckIns = db.dailyCheckIns.filter((checkIn) => !smokeUserIds.has(checkIn.userId));
  db.reports = db.reports.filter((report) => !smokeUserIds.has(report.reporterId) && !smokeUserIds.has(report.reportedUserId) && !smokeDinnerIds.has(report.dinnerId));
  db.blocks = db.blocks.filter((block) => !smokeUserIds.has(block.blockerId) && !smokeUserIds.has(block.blockedUserId));
  db.introRequests = db.introRequests.filter((request) => !smokeUserIds.has(request.requesterId) && !smokeUserIds.has(request.targetUserId));
  db.notifications = db.notifications.filter((notification) => (
    !smokeUserIds.has(notification.userId)
    && !/Casey Morgan|Smoke Test|Member Hosted Test Table|Taylor Signal|casey\.\d+@example\.com/i.test(`${notification.subject} ${notification.body}`)
  ));
  const after = Object.fromEntries(Object.entries(db).filter(([, value]) => Array.isArray(value)).map(([key, value]) => [key, value.length]));
  return Object.fromEntries(Object.keys(before).map((key) => [key, before[key] - after[key]]).filter(([, removed]) => removed > 0));
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  res.end(body);
}

function sendError(res, status, message, details) {
  sendJson(res, status, { error: { message, details: details || null } });
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Request body is too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Request body must be valid JSON."));
      }
    });
    req.on("error", reject);
  });
}

function cleanString(value, max = 240) {
  if (value === undefined || value === null) return "";
  return String(value).replace(/\s+/g, " ").trim().slice(0, max);
}

function cleanList(value, maxItems = 12) {
  const list = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];
  return [...new Set(list.map((item) => cleanString(item, 80).toLowerCase()).filter(Boolean))].slice(0, maxItems);
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function findUser(userId) {
  return db.users.find((user) => user.id === userId) || null;
}

function findProfile(userId) {
  return db.profiles.find((profile) => profile.userId === userId) || null;
}

function currentUser(req) {
  const userId = req.headers["x-user-id"];
  if (!userId) return null;
  return findUser(String(userId));
}

function requireUser(req, res) {
  const user = currentUser(req);
  if (!user) {
    sendError(res, 401, "Sign in is required.");
    return null;
  }
  return user;
}

function requireApproved(req, res) {
  const user = requireUser(req, res);
  if (!user) return null;
  if (user.status !== "approved") {
    sendError(res, 403, "Sign in with an active member account to use this feature.");
    return null;
  }
  return user;
}

function requireAdmin(req, res) {
  const user = requireUser(req, res);
  if (!user) return null;
  if (user.role !== "admin") {
    sendError(res, 403, "Admin access is required.");
    return null;
  }
  return user;
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt
  };
}

function publicProfile(profile) {
  if (!profile) return null;
  const user = findUser(profile.userId);
  return {
    ...profile,
    email: user ? user.email : "",
    accountStatus: user ? user.status : "unknown",
    role: user ? user.role : "member"
  };
}

function addNotification(userId, type, subject, body) {
  const notification = {
    id: id("not"),
    userId,
    type,
    subject: cleanString(subject, 120),
    body: cleanString(body, 500),
    status: "queued",
    createdAt: now()
  };
  db.notifications.unshift(notification);
  return notification;
}

function pairBlocked(a, b) {
  return db.blocks.some((block) => (
    (block.blockerId === a && block.blockedUserId === b) ||
    (block.blockerId === b && block.blockedUserId === a)
  ));
}

function arrayOverlap(a, b) {
  const set = new Set((a || []).map((item) => String(item).toLowerCase()));
  return (b || []).filter((item) => set.has(String(item).toLowerCase()));
}

function budgetRank(value) {
  if (value === "$50-$100") return 1;
  if (value === "$100-$200") return 2;
  if (value === "$200+") return 3;
  return 0;
}

function complementaryIndustries(a, b) {
  const pairs = [
    ["AI", "Venture Capital"],
    ["Finance", "AI"],
    ["Finance", "Venture Capital"],
    ["Design", "AI"],
    ["Design", "Health Tech"],
    ["Health Tech", "Venture Capital"],
    ["Community", "AI"]
  ];
  return pairs.some(([left, right]) => (
    (a === left && b === right) || (a === right && b === left)
  ));
}

function scoreMatch(sourceProfile, targetProfile) {
  const reasons = [];
  let score = 0;
  if (sourceProfile.city && sourceProfile.city === targetProfile.city) {
    score += 30;
    reasons.push("same city");
  }
  const availability = arrayOverlap(sourceProfile.availability, targetProfile.availability);
  if (availability.length) {
    score += Math.min(25, availability.length * 10);
    reasons.push(`availability overlap: ${availability.join(", ")}`);
  }
  const interests = arrayOverlap(sourceProfile.interests, targetProfile.interests);
  if (interests.length) {
    score += Math.min(18, interests.length * 6);
    reasons.push(`shared interests: ${interests.join(", ")}`);
  }
  const goals = arrayOverlap(sourceProfile.goals, targetProfile.goals);
  if (goals.length) {
    score += Math.min(16, goals.length * 8);
    reasons.push(`aligned goals: ${goals.join(", ")}`);
  }
  if (sourceProfile.industry && targetProfile.industry && sourceProfile.industry === targetProfile.industry) {
    score += 8;
    reasons.push("same industry");
  } else if (complementaryIndustries(sourceProfile.industry, targetProfile.industry)) {
    score += 14;
    reasons.push("complementary industries");
  }
  const budgetDelta = Math.abs(budgetRank(sourceProfile.dinnerBudget) - budgetRank(targetProfile.dinnerBudget));
  if (budgetDelta === 0 && sourceProfile.dinnerBudget) {
    score += 10;
    reasons.push("same dinner budget");
  } else if (budgetDelta === 1) {
    score += 4;
    reasons.push("nearby dinner budget");
  }
  const reputation = Number(targetProfile.reputationScore || 0);
  if (reputation >= 95) score += 6;
  if (Number(targetProfile.noShowCount || 0) > 0) score -= Number(targetProfile.noShowCount) * 10;
  return {
    score: Math.max(0, Math.min(100, score)),
    reasons: reasons.slice(0, 5)
  };
}

function profileCompleteness(profile) {
  if (!profile) return 0;
  const checks = [
    profile.fullName,
    profile.city,
    profile.neighborhood,
    profile.jobTitle,
    profile.company,
    profile.industry,
    profile.linkedinUrl,
    profile.bio && profile.bio.length > 80,
    Array.isArray(profile.interests) && profile.interests.length >= 3,
    Array.isArray(profile.goals) && profile.goals.length >= 2,
    Array.isArray(profile.availability) && profile.availability.length >= 2,
    Array.isArray(profile.dietaryPreferences) && profile.dietaryPreferences.length >= 1,
    profile.dinnerBudget
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

function latestMatchAction(userId, targetUserId) {
  return db.matchActions
    .filter((item) => item.userId === userId && item.targetUserId === targetUserId)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))[0] || null;
}

function matchActionSummary(userId) {
  const actions = db.matchActions.filter((item) => item.userId === userId);
  return {
    saved: actions.filter((item) => item.action === "saved").length,
    liked: actions.filter((item) => item.action === "liked").length,
    passed: actions.filter((item) => item.action === "passed").length
  };
}

function memberStats(user) {
  const profile = findProfile(user.id);
  const myInvites = db.dinnerInvites.filter((invite) => invite.userId === user.id);
  const myFeedback = db.feedback.filter((item) => item.reviewerId === user.id);
  const myRequests = db.tableRequests.filter((item) => item.userId === user.id);
  const actions = matchActionSummary(user.id);
  const accepted = myInvites.filter((invite) => ["accepted", "attended"].includes(invite.status)).length;
  const momentum = Math.min(100, Math.round(
    profileCompleteness(profile) * 0.28 +
    actions.saved * 8 +
    actions.liked * 10 +
    accepted * 14 +
    myFeedback.length * 10 +
    myRequests.filter((item) => ["requested", "planned"].includes(item.status)).length * 12
  ));
  return {
    profileCompleteness: profileCompleteness(profile),
    momentum,
    matchActions: actions,
    acceptedTables: accepted,
    tableRequests: myRequests.length,
    feedbackGiven: myFeedback.length,
    referralCode: `${String(profile?.fullName || user.email).split(/\s+/)[0].toUpperCase()}${String(user.id).slice(-4).toUpperCase()}`
  };
}

function nextActionsFor(user) {
  const profile = findProfile(user.id);
  const stats = memberStats(user);
  const actions = [];
  const pendingInvite = dinnerBundleForUser(user)
    .flatMap((dinner) => dinner.invites.map((invite) => ({ dinner, invite })))
    .find((item) => item.invite.userId === user.id && item.invite.status === "invited");
  const feedbackDue = dinnerBundleForUser(user)
    .find((dinner) => dinner.status === "completed" && !db.feedback.some((item) => item.dinnerId === dinner.id && item.reviewerId === user.id));
  const activeRequest = db.tableRequests.find((item) => item.userId === user.id && ["requested", "planned"].includes(item.status));
  if (pendingInvite) {
    actions.push({
      type: "rsvp",
      title: "RSVP to your next table",
      body: `${pendingInvite.dinner.title} needs your answer before the host locks the room.`,
      view: "dinners",
      priority: 1
    });
  }
  if (stats.profileCompleteness < 85) {
    actions.push({
      type: "profile",
      title: "Sharpen your signal",
      body: "Richer profiles get better tables. Add goals, availability, and a real bio.",
      view: "profile",
      priority: 2
    });
  }
  if (!activeRequest) {
    actions.push({
      type: "table_request",
      title: "Host or request your next table",
      body: "Create a table yourself or ask for help finding the right room.",
      view: "dinners",
      priority: 3
    });
  }
  if (stats.matchActions.saved < 2) {
    actions.push({
      type: "discover",
      title: "Save two promising people",
      body: "Saving members helps TableList learn who you actually want to meet.",
      view: "matches",
      priority: 4
    });
  }
  if (feedbackDue) {
    actions.push({
      type: "feedback",
      title: "Close the loop",
      body: `Leave feedback for ${feedbackDue.title} so future rooms get better.`,
      view: "dinners",
      priority: 5
    });
  }
  if (!db.referrals.some((item) => item.userId === user.id)) {
    actions.push({
      type: "referral",
      title: "Bring one excellent person",
      body: "The best rooms grow by trusted referral, not cold acquisition.",
      view: "dashboard",
      priority: 6
    });
  }
  return actions.sort((a, b) => a.priority - b.priority).slice(0, 5);
}

function dinnerPrep(dinner) {
  const guests = db.dinnerInvites
    .filter((invite) => invite.dinnerId === dinner.id)
    .map((invite) => findProfile(invite.userId))
    .filter(Boolean);
  const industries = [...new Set(guests.map((profile) => profile.industry).filter(Boolean))];
  const topics = [...new Set([...(dinner.topics || []), ...industries])].slice(0, 6);
  const prompts = db.promptPacks
    .filter((pack) => topics.some((topic) => `${pack.title} ${pack.prompts.join(" ")}`.toLowerCase().includes(String(topic).toLowerCase().split(" ")[0])))
    .flatMap((pack) => pack.prompts)
    .slice(0, 4);
  const fallback = [
    "What are you unusually curious about this month?",
    "Which problem should more smart people be working on?",
    "What connection would make the next ninety days easier?"
  ];
  return {
    guests: guests.map(publicProfile),
    industries,
    sharedTopics: topics,
    prompts: prompts.length ? prompts : fallback,
    checklist: ["RSVP", "Deposit hold", "Dietary notes", "Guest context", "Post-dinner feedback"]
  };
}

function getMatchesFor(userId) {
  const source = findProfile(userId);
  if (!source) return [];
  return db.profiles
    .filter((target) => target.userId !== userId)
    .filter((target) => {
      const user = findUser(target.userId);
      return user && user.status === "approved" && user.role !== "admin";
    })
    .filter((target) => !pairBlocked(userId, target.userId))
    .filter((target) => latestMatchAction(userId, target.userId)?.action !== "passed")
    .map((target) => {
      const scored = scoreMatch(source, target);
      return { profile: publicProfile(target), score: scored.score, reasons: scored.reasons, action: latestMatchAction(userId, target.userId) };
    })
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
}

function dinnerBundleForUser(user) {
  const isAdmin = user.role === "admin";
  const inviteIds = new Set(db.dinnerInvites.filter((invite) => invite.userId === user.id).map((invite) => invite.dinnerId));
  const dinners = db.dinners
    .filter((dinner) => isAdmin || inviteIds.has(dinner.id))
    .map((dinner) => ({
      ...dinner,
      invites: db.dinnerInvites.filter((invite) => invite.dinnerId === dinner.id),
      deposits: db.deposits.filter((deposit) => deposit.dinnerId === dinner.id),
      messages: db.messages.filter((message) => message.dinnerId === dinner.id),
      prep: dinnerPrep(dinner)
    }));
  return dinners.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
}

function metrics() {
  const approvedMembers = db.users.filter((user) => user.role !== "admin" && user.status === "approved").length;
  const pendingApplications = db.applications.filter((app) => app.status === "pending").length;
  const totalInvites = db.dinnerInvites.length;
  const acceptedInvites = db.dinnerInvites.filter((invite) => ["accepted", "attended"].includes(invite.status)).length;
  const noShows = db.dinnerInvites.filter((invite) => invite.status === "no_show").length;
  const rated = db.feedback.filter((item) => Number(item.rating) > 0);
  const averageRating = rated.length
    ? Math.round((rated.reduce((sum, item) => sum + Number(item.rating), 0) / rated.length) * 10) / 10
    : null;
  return {
    approvedMembers,
    pendingApplications,
    proposedDinners: db.dinners.filter((dinner) => dinner.status === "proposed").length,
    confirmedDinners: db.dinners.filter((dinner) => dinner.status === "confirmed").length,
    completedDinners: db.dinners.filter((dinner) => dinner.status === "completed").length,
    inviteAcceptRate: totalInvites ? Math.round((acceptedInvites / totalInvites) * 100) : 0,
    noShowRate: totalInvites ? Math.round((noShows / totalInvites) * 100) : 0,
    averageRating,
    openReports: db.reports.filter((report) => report.status === "open").length,
    outboxQueued: db.notifications.filter((notification) => notification.status === "queued").length,
    savedMatches: db.matchActions.filter((item) => item.action === "saved").length,
    tableRequests: db.tableRequests.filter((item) => ["requested", "planned"].includes(item.status)).length,
    referrals: db.referrals.length,
    weeklyCheckIns: db.dailyCheckIns.filter((item) => (Date.now() - new Date(item.createdAt).getTime()) < 7 * 86400000).length
  };
}

function adminOverview() {
  return {
    metrics: metrics(),
    users: db.users.map(publicUser),
    profiles: db.profiles.map(publicProfile),
    applications: db.applications,
    dinners: dinnerBundleForUser({ id: "usr_admin", role: "admin" }),
    reports: db.reports,
    blocks: db.blocks,
    introRequests: db.introRequests,
    matchActions: db.matchActions,
    tableRequests: db.tableRequests,
    referrals: db.referrals,
    dailyCheckIns: db.dailyCheckIns,
    notifications: db.notifications,
    promptPacks: db.promptPacks,
    restaurants: db.restaurants
  };
}

function upsertProfile(userId, payload) {
  let profile = findProfile(userId);
  const stamp = now();
  if (!profile) {
    profile = {
      id: id("pro"),
      userId,
      createdAt: stamp,
      noShowCount: 0,
      reputationScore: 100,
      visibility: "members"
    };
    db.profiles.push(profile);
  }
  Object.assign(profile, {
    fullName: cleanString(payload.fullName, 120),
    photoUrl: cleanString(payload.photoUrl, 400),
    city: cleanString(payload.city, 80),
    neighborhood: cleanString(payload.neighborhood, 80),
    jobTitle: cleanString(payload.jobTitle, 120),
    company: cleanString(payload.company, 120),
    industry: cleanString(payload.industry, 80),
    linkedinUrl: cleanString(payload.linkedinUrl, 240),
    bio: cleanString(payload.bio, 700),
    interests: cleanList(payload.interests),
    goals: cleanList(payload.goals),
    meetingPrefs: cleanList(payload.meetingPrefs),
    dinnerBudget: cleanString(payload.dinnerBudget, 40),
    dietaryPreferences: cleanList(payload.dietaryPreferences),
    availability: cleanList(payload.availability),
    updatedAt: stamp
  });
  if (!profile.fullName) profile.fullName = "New Member";
  if (!profile.reputationScore) profile.reputationScore = 100;
  return profile;
}

async function handleApi(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;
  const method = req.method || "GET";

  if (method === "GET" && pathname === "/api/health") {
    sendJson(res, 200, { ok: true, app: db.meta.appName, updatedAt: db.meta.updatedAt });
    return;
  }

  if (method === "POST" && pathname === "/api/login") {
    const body = await readJson(req);
    const email = cleanString(body.email, 160).toLowerCase();
    if (!validEmail(email)) {
      sendError(res, 400, "Enter a valid email address.");
      return;
    }
    const user = db.users.find((item) => item.email.toLowerCase() === email);
    if (!user || user.role !== "member") {
      sendError(res, 404, "No account exists for that email. Apply first.");
      return;
    }
    user.lastLoginAt = now();
    saveDb();
    sendJson(res, 200, { user: publicUser(user), profile: publicProfile(findProfile(user.id)) });
    return;
  }

  if (method === "POST" && pathname === "/api/apply") {
    const body = await readJson(req);
    const email = cleanString(body.email, 160).toLowerCase();
    if (!validEmail(email)) {
      sendError(res, 400, "Enter a valid work email.");
      return;
    }
    if (!cleanString(body.linkedinUrl, 240).startsWith("http")) {
      sendError(res, 400, "A LinkedIn URL is required for vetting.");
      return;
    }
    let user = db.users.find((item) => item.email.toLowerCase() === email);
    if (user) {
      sendJson(res, 200, { user: publicUser(user), profile: publicProfile(findProfile(user.id)), application: db.applications.find((app) => app.userId === user.id) || null });
      return;
    }
    const stamp = now();
    user = {
      id: id("usr"),
      email,
      role: "member",
      status: "approved",
      createdAt: stamp,
      lastLoginAt: stamp
    };
    db.users.push(user);
    const profile = upsertProfile(user.id, body);
    const application = {
      id: id("app"),
      userId: user.id,
      status: "approved",
      linkedinUrl: cleanString(body.linkedinUrl, 240),
      reasonForJoining: cleanString(body.reasonForJoining, 700),
      referralCode: cleanString(body.referralCode, 80),
      reviewedBy: null,
      reviewedAt: stamp,
      createdAt: stamp
    };
    db.applications.push(application);
    saveDb();
    sendJson(res, 201, { user: publicUser(user), profile: publicProfile(profile), application });
    return;
  }

  if (method === "GET" && pathname === "/api/bootstrap") {
    const user = currentUser(req);
    if (!user) {
      sendJson(res, 200, {
        appName: db.meta.appName,
        demoAccounts: db.users.map((item) => ({ email: item.email, role: item.role, status: item.status }))
      });
      return;
    }
    const profile = findProfile(user.id);
    const ownInviteIds = new Set(db.dinnerInvites.filter((invite) => invite.userId === user.id).map((invite) => invite.id));
    sendJson(res, 200, {
      appName: db.meta.appName,
      me: publicUser(user),
      profile: publicProfile(profile),
      application: db.applications.find((app) => app.userId === user.id) || null,
      profiles: db.profiles
        .filter((item) => {
          const itemUser = findUser(item.userId);
          return itemUser && itemUser.status === "approved" && itemUser.role !== "admin";
        })
        .map(publicProfile),
      dinners: dinnerBundleForUser(user),
      feedback: db.feedback.filter((item) => item.reviewerId === user.id),
      reports: db.reports.filter((item) => item.reporterId === user.id),
      blocks: db.blocks.filter((item) => item.blockerId === user.id),
      introRequests: db.introRequests.filter((item) => item.requesterId === user.id || item.targetUserId === user.id),
      matchActions: db.matchActions.filter((item) => item.userId === user.id),
      tableRequests: db.tableRequests.filter((item) => item.userId === user.id),
      referrals: db.referrals.filter((item) => item.userId === user.id),
      dailyCheckIns: db.dailyCheckIns.filter((item) => item.userId === user.id).slice(0, 10),
      deposits: db.deposits.filter((deposit) => user.role === "admin" || deposit.userId === user.id || ownInviteIds.has(deposit.dinnerInviteId)),
      notifications: db.notifications.filter((item) => item.userId === user.id).slice(0, 40),
      promptPacks: db.promptPacks,
      restaurants: db.restaurants,
      stats: memberStats(user),
      nextActions: user.status === "approved" ? nextActionsFor(user) : [],
      demoAccounts: db.users.map((item) => ({ email: item.email, role: item.role, status: item.status, id: item.id })),
      admin: user.role === "admin" ? adminOverview() : null
    });
    return;
  }

  if (method === "PATCH" && pathname === "/api/profile") {
    const user = requireUser(req, res);
    if (!user) return;
    const body = await readJson(req);
    const profile = upsertProfile(user.id, body);
    saveDb();
    sendJson(res, 200, { profile: publicProfile(profile) });
    return;
  }

  if (method === "GET" && pathname === "/api/matches") {
    const user = requireApproved(req, res);
    if (!user) return;
    sendJson(res, 200, { matches: getMatchesFor(user.id) });
    return;
  }

  const matchActionRoute = pathname.match(/^\/api\/matches\/([^/]+)\/action$/);
  if (method === "POST" && matchActionRoute) {
    const user = requireApproved(req, res);
    if (!user) return;
    const targetUserId = cleanString(matchActionRoute[1], 80);
    const target = findUser(targetUserId);
    if (!target || target.status !== "approved" || target.id === user.id || pairBlocked(user.id, target.id)) {
      sendError(res, 400, "That member cannot be acted on.");
      return;
    }
    const body = await readJson(req);
    const action = cleanString(body.action, 40);
    if (!["saved", "liked", "passed"].includes(action)) {
      sendError(res, 400, "Action must be saved, liked, or passed.");
      return;
    }
    let matchAction = latestMatchAction(user.id, targetUserId);
    if (!matchAction) {
      matchAction = {
        id: id("ma"),
        userId: user.id,
        targetUserId,
        createdAt: now()
      };
      db.matchActions.push(matchAction);
    }
    matchAction.action = action;
    matchAction.note = cleanString(body.note, 400);
    matchAction.updatedAt = now();
    if (action === "liked" || action === "saved") {
      db.users.filter((item) => item.role === "admin").forEach((admin) => {
        addNotification(admin.id, "match_signal", "New match signal", `${findProfile(user.id)?.fullName || user.email} ${action} ${findProfile(targetUserId)?.fullName || target.email}.`);
      });
    }
    saveDb();
    sendJson(res, 200, { matchAction, stats: memberStats(user), matches: getMatchesFor(user.id) });
    return;
  }

  if (method === "POST" && pathname === "/api/intro-requests") {
    const user = requireApproved(req, res);
    if (!user) return;
    const body = await readJson(req);
    const targetUserId = cleanString(body.targetUserId, 80);
    const target = findUser(targetUserId);
    if (!target || target.status !== "approved" || target.id === user.id || pairBlocked(user.id, target.id)) {
      sendError(res, 400, "That member cannot be requested.");
      return;
    }
    const existing = db.introRequests.find((item) => item.requesterId === user.id && item.targetUserId === target.id && item.status === "requested");
    if (existing) {
      sendJson(res, 200, { introRequest: existing });
      return;
    }
    const introRequest = {
      id: id("intro"),
      requesterId: user.id,
      targetUserId: target.id,
      status: "requested",
      note: cleanString(body.note, 400),
      createdAt: now(),
      updatedAt: now()
    };
    db.introRequests.unshift(introRequest);
    db.users.filter((item) => item.role === "admin").forEach((admin) => {
      addNotification(admin.id, "intro_request", "Intro requested", `${findProfile(user.id)?.fullName || user.email} requested an introduction.`);
    });
    saveDb();
    sendJson(res, 201, { introRequest });
    return;
  }

  if (method === "POST" && pathname === "/api/table-requests") {
    const user = requireApproved(req, res);
    if (!user) return;
    const body = await readJson(req);
    const tableRequest = {
      id: id("tr"),
      userId: user.id,
      status: "requested",
      city: cleanString(body.city, 80) || findProfile(user.id)?.city || "New York",
      format: cleanString(body.format, 80) || "small table",
      goal: cleanString(body.goal, 700),
      idealGuests: cleanList(body.idealGuests, 8),
      budget: cleanString(body.budget, 40) || findProfile(user.id)?.dinnerBudget || "$100-$200",
      availability: cleanList(body.availability, 10),
      note: cleanString(body.note, 700),
      createdAt: now(),
      updatedAt: now()
    };
    if (!tableRequest.goal) {
      sendError(res, 400, "Describe what this table should accomplish.");
      return;
    }
    db.tableRequests.unshift(tableRequest);
    db.users.filter((item) => item.role === "admin").forEach((admin) => {
      addNotification(admin.id, "table_request", "New table request", `${findProfile(user.id)?.fullName || user.email} requested a ${tableRequest.format}.`);
    });
    saveDb();
    sendJson(res, 201, { tableRequest, nextActions: nextActionsFor(user), stats: memberStats(user) });
    return;
  }

  if (method === "POST" && pathname === "/api/referrals") {
    const user = requireApproved(req, res);
    if (!user) return;
    const body = await readJson(req);
    const email = cleanString(body.email, 160).toLowerCase();
    if (!validEmail(email)) {
      sendError(res, 400, "Referral needs a valid email.");
      return;
    }
    const referral = {
      id: id("ref"),
      userId: user.id,
      name: cleanString(body.name, 120),
      email,
      linkedinUrl: cleanString(body.linkedinUrl, 240),
      note: cleanString(body.note, 500),
      status: "invited",
      createdAt: now(),
      updatedAt: now()
    };
    db.referrals.unshift(referral);
    db.users.filter((item) => item.role === "admin").forEach((admin) => {
      addNotification(admin.id, "referral", "New referral", `${findProfile(user.id)?.fullName || user.email} referred ${referral.name || referral.email}.`);
    });
    saveDb();
    sendJson(res, 201, { referral, stats: memberStats(user) });
    return;
  }

  if (method === "POST" && pathname === "/api/check-ins") {
    const user = requireApproved(req, res);
    if (!user) return;
    const body = await readJson(req);
    const checkIn = {
      id: id("ci"),
      userId: user.id,
      priority: cleanString(body.priority, 500),
      availabilityThisWeek: cleanList(body.availabilityThisWeek, 10),
      mood: cleanString(body.mood, 80),
      note: cleanString(body.note, 500),
      createdAt: now()
    };
    if (!checkIn.priority) {
      sendError(res, 400, "Add the one thing you want this week.");
      return;
    }
    db.dailyCheckIns.unshift(checkIn);
    db.users.filter((item) => item.role === "admin").forEach((admin) => {
      addNotification(admin.id, "check_in", "Member intent updated", `${findProfile(user.id)?.fullName || user.email}: ${checkIn.priority}`);
    });
    saveDb();
    sendJson(res, 201, { checkIn, nextActions: nextActionsFor(user), stats: memberStats(user) });
    return;
  }

  if (method === "POST" && pathname === "/api/dinners") {
    const host = requireApproved(req, res);
    if (!host) return;
    const body = await readJson(req);
    const submittedUserIds = (Array.isArray(body.userIds) ? body.userIds : []).map((item) => cleanString(item, 80)).filter(Boolean);
    const userIds = [...new Set(host.role === "admin" ? submittedUserIds : [host.id, ...submittedUserIds])];
    if (userIds.length < 2) {
      sendError(res, 400, host.role === "admin" ? "Invite at least two approved members." : "Invite at least one other approved member.");
      return;
    }
    const approved = userIds.map(findUser).filter((user) => user && user.status === "approved" && user.role !== "admin");
    if (approved.length !== userIds.length) {
      sendError(res, 400, "All invitees must be active members.");
      return;
    }
    for (let i = 0; i < userIds.length; i += 1) {
      for (let j = i + 1; j < userIds.length; j += 1) {
        if (pairBlocked(userIds[i], userIds[j])) {
          sendError(res, 409, "One or more selected members have blocked each other.");
          return;
        }
      }
    }
    const dinner = {
      id: id("din"),
      title: cleanString(body.title, 140) || "Curated Professional Dinner",
      format: cleanString(body.format, 40) || "small_table",
      city: cleanString(body.city, 80) || "New York",
      neighborhood: cleanString(body.neighborhood, 80),
      locationName: cleanString(body.locationName, 140) || "TBD",
      locationAddress: cleanString(body.locationAddress, 240),
      scheduledAt: cleanString(body.scheduledAt, 80) || daysFromNow(7),
      budget: cleanString(body.budget, 40) || "$100-$200",
      depositAmountCents: Math.max(0, Math.min(20000, Number(body.depositAmountCents || 0))),
      status: "proposed",
      hostUserId: host.id,
      capacity: Math.max(userIds.length, Math.min(12, Number(body.capacity || userIds.length))),
      topics: cleanList(body.topics, 8),
      restaurantNotes: cleanString(body.restaurantNotes, 600),
      createdBy: host.id,
      createdAt: now(),
      updatedAt: now()
    };
    db.dinners.unshift(dinner);
    for (const userId of userIds) {
      const invite = {
        id: id("inv"),
        dinnerId: dinner.id,
        userId,
        status: "invited",
        depositStatus: dinner.depositAmountCents > 0 ? "requested" : "not_required",
        respondedAt: null,
        attended: null,
        createdAt: now(),
        updatedAt: now()
      };
      if (userId === host.id && host.role !== "admin") {
        invite.status = "accepted";
        invite.respondedAt = now();
        invite.depositStatus = dinner.depositAmountCents > 0 ? "authorized" : "not_required";
      }
      db.dinnerInvites.push(invite);
      if (dinner.depositAmountCents > 0) {
        db.deposits.push({
          id: id("dep"),
          dinnerInviteId: invite.id,
          userId,
          dinnerId: dinner.id,
          amountCents: dinner.depositAmountCents,
          currency: "USD",
          status: userId === host.id && host.role !== "admin" ? "authorized" : "requested",
          createdAt: now(),
          updatedAt: now()
        });
      }
      addNotification(userId, "dinner_invite", userId === host.id ? "You are hosting a table" : "New table invite", userId === host.id ? `${dinner.title} is ready for guest RSVPs.` : `You have been invited to ${dinner.title}.`);
    }
    db.messages.push({
      id: id("msg"),
      dinnerId: dinner.id,
      senderId: host.id,
      body: host.role === "admin" ? "Welcome. Please RSVP so the host can confirm the table." : "Welcome. I am hosting this table. Please RSVP so we can confirm the room.",
      createdAt: now()
    });
    db.users.filter((item) => item.role === "admin").forEach((admin) => {
      addNotification(admin.id, "member_hosted_table", "Member hosted a table", `${findProfile(host.id)?.fullName || host.email} created ${dinner.title}.`);
    });
    saveDb();
    sendJson(res, 201, { dinner });
    return;
  }

  const dinnerPatch = pathname.match(/^\/api\/dinners\/([^/]+)$/);
  if (method === "PATCH" && dinnerPatch) {
    const actor = requireApproved(req, res);
    if (!actor) return;
    const dinner = db.dinners.find((item) => item.id === dinnerPatch[1]);
    if (!dinner) {
      sendError(res, 404, "Dinner not found.");
      return;
    }
    if (actor.role !== "admin" && dinner.hostUserId !== actor.id) {
      sendError(res, 403, "Only the table host can update this table.");
      return;
    }
    const body = await readJson(req);
    const allowedStatuses = ["proposed", "confirmed", "completed", "canceled"];
    if (body.status && !allowedStatuses.includes(body.status)) {
      sendError(res, 400, "Invalid dinner status.");
      return;
    }
    Object.assign(dinner, {
      title: body.title !== undefined ? cleanString(body.title, 140) : dinner.title,
      locationName: body.locationName !== undefined ? cleanString(body.locationName, 140) : dinner.locationName,
      locationAddress: body.locationAddress !== undefined ? cleanString(body.locationAddress, 240) : dinner.locationAddress,
      scheduledAt: body.scheduledAt !== undefined ? cleanString(body.scheduledAt, 80) : dinner.scheduledAt,
      status: body.status || dinner.status,
      restaurantNotes: body.restaurantNotes !== undefined ? cleanString(body.restaurantNotes, 600) : dinner.restaurantNotes,
      updatedAt: now()
    });
    saveDb();
    sendJson(res, 200, { dinner });
    return;
  }

  const rsvpMatch = pathname.match(/^\/api\/dinners\/([^/]+)\/rsvp$/);
  if (method === "POST" && rsvpMatch) {
    const user = requireApproved(req, res);
    if (!user) return;
    const body = await readJson(req);
    const dinner = db.dinners.find((item) => item.id === rsvpMatch[1]);
    const invite = db.dinnerInvites.find((item) => item.dinnerId === rsvpMatch[1] && item.userId === user.id);
    if (!dinner || !invite) {
      sendError(res, 404, "Dinner invite not found.");
      return;
    }
    const status = cleanString(body.status, 40);
    if (!["accepted", "declined"].includes(status)) {
      sendError(res, 400, "RSVP status must be accepted or declined.");
      return;
    }
    invite.status = status;
    invite.respondedAt = now();
    invite.updatedAt = now();
    const deposit = db.deposits.find((item) => item.dinnerInviteId === invite.id);
    if (deposit && status === "accepted") {
      deposit.status = "authorized";
      deposit.updatedAt = now();
      invite.depositStatus = "authorized";
    }
    if (deposit && status === "declined") {
      deposit.status = "released";
      deposit.updatedAt = now();
      invite.depositStatus = "released";
    }
    const acceptedCount = db.dinnerInvites.filter((item) => item.dinnerId === dinner.id && item.status === "accepted").length;
    if (acceptedCount >= 2 && dinner.status === "proposed") {
      dinner.status = "confirmed";
      dinner.updatedAt = now();
      db.dinnerInvites
        .filter((item) => item.dinnerId === dinner.id && item.status === "accepted")
        .forEach((item) => addNotification(item.userId, "dinner_confirmed", "Dinner confirmed", `${dinner.title} is confirmed.`));
    }
    db.users.filter((item) => item.role === "admin").forEach((admin) => {
      addNotification(admin.id, "rsvp", "RSVP updated", `${findProfile(user.id)?.fullName || user.email} ${status} ${dinner.title}.`);
    });
    saveDb();
    sendJson(res, 200, { invite, dinner });
    return;
  }

  const messageMatch = pathname.match(/^\/api\/dinners\/([^/]+)\/messages$/);
  if (method === "POST" && messageMatch) {
    const user = requireApproved(req, res);
    if (!user) return;
    const dinner = db.dinners.find((item) => item.id === messageMatch[1]);
    const invite = db.dinnerInvites.find((item) => item.dinnerId === messageMatch[1] && item.userId === user.id);
    if (!dinner || (!invite && user.role !== "admin")) {
      sendError(res, 404, "Dinner chat not found.");
      return;
    }
    const body = await readJson(req);
    const text = cleanString(body.body, 700);
    if (!text) {
      sendError(res, 400, "Message cannot be empty.");
      return;
    }
    const message = { id: id("msg"), dinnerId: dinner.id, senderId: user.id, body: text, createdAt: now() };
    db.messages.push(message);
    saveDb();
    sendJson(res, 201, { message });
    return;
  }

  const feedbackMatch = pathname.match(/^\/api\/dinners\/([^/]+)\/feedback$/);
  if (method === "POST" && feedbackMatch) {
    const user = requireApproved(req, res);
    if (!user) return;
    const dinner = db.dinners.find((item) => item.id === feedbackMatch[1]);
    const invite = db.dinnerInvites.find((item) => item.dinnerId === feedbackMatch[1] && item.userId === user.id);
    if (!dinner || !invite) {
      sendError(res, 404, "Dinner not found.");
      return;
    }
    const body = await readJson(req);
    const rating = Math.max(1, Math.min(5, Number(body.rating || 0)));
    if (!rating) {
      sendError(res, 400, "Rating is required.");
      return;
    }
    let feedback = db.feedback.find((item) => item.dinnerId === dinner.id && item.reviewerId === user.id);
    if (!feedback) {
      feedback = { id: id("fb"), dinnerId: dinner.id, reviewerId: user.id, createdAt: now() };
      db.feedback.push(feedback);
    }
    Object.assign(feedback, {
      rating,
      wouldMeetAgain: Boolean(body.wouldMeetAgain),
      professionalFit: Math.max(1, Math.min(5, Number(body.professionalFit || rating))),
      socialFit: Math.max(1, Math.min(5, Number(body.socialFit || rating))),
      safetyConcern: Boolean(body.safetyConcern),
      notes: cleanString(body.notes, 700),
      updatedAt: now()
    });
    if (feedback.safetyConcern) {
      db.users.filter((item) => item.role === "admin").forEach((admin) => {
        addNotification(admin.id, "safety", "Safety concern in feedback", `${findProfile(user.id)?.fullName || user.email} flagged ${dinner.title}.`);
      });
    }
    saveDb();
    sendJson(res, 200, { feedback });
    return;
  }

  if (method === "POST" && pathname === "/api/reports") {
    const user = requireApproved(req, res);
    if (!user) return;
    const body = await readJson(req);
    const reportedUserId = cleanString(body.reportedUserId, 80);
    if (!findUser(reportedUserId) || reportedUserId === user.id) {
      sendError(res, 400, "Choose a valid member to report.");
      return;
    }
    const report = {
      id: id("rep"),
      reporterId: user.id,
      reportedUserId,
      dinnerId: cleanString(body.dinnerId, 80),
      reason: cleanString(body.reason, 900),
      severity: cleanString(body.severity, 40) || "medium",
      status: "open",
      notes: "",
      createdAt: now(),
      updatedAt: now()
    };
    if (!report.reason) {
      sendError(res, 400, "Report reason is required.");
      return;
    }
    db.reports.unshift(report);
    db.users.filter((item) => item.role === "admin").forEach((admin) => {
      addNotification(admin.id, "report", "New safety report", `${findProfile(user.id)?.fullName || user.email} filed a report.`);
    });
    saveDb();
    sendJson(res, 201, { report });
    return;
  }

  if (method === "POST" && pathname === "/api/blocks") {
    const user = requireApproved(req, res);
    if (!user) return;
    const body = await readJson(req);
    const blockedUserId = cleanString(body.blockedUserId, 80);
    if (!findUser(blockedUserId) || blockedUserId === user.id) {
      sendError(res, 400, "Choose a valid member to block.");
      return;
    }
    let block = db.blocks.find((item) => item.blockerId === user.id && item.blockedUserId === blockedUserId);
    if (!block) {
      block = { id: id("blk"), blockerId: user.id, blockedUserId, createdAt: now() };
      db.blocks.push(block);
    }
    saveDb();
    sendJson(res, 201, { block });
    return;
  }

  if (method === "GET" && pathname === "/api/admin/overview") {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    sendJson(res, 200, adminOverview());
    return;
  }

  if (method === "POST" && pathname === "/api/admin/smoke-data/cleanup") {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const removed = cleanupSmokeData();
    saveDb();
    sendJson(res, 200, { removed });
    return;
  }

  const tableRequestMatch = pathname.match(/^\/api\/admin\/table-requests\/([^/]+)\/status$/);
  if (method === "POST" && tableRequestMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const body = await readJson(req);
    const status = cleanString(body.status, 40);
    if (!["requested", "planned", "fulfilled", "declined"].includes(status)) {
      sendError(res, 400, "Invalid table request status.");
      return;
    }
    const tableRequest = db.tableRequests.find((item) => item.id === tableRequestMatch[1]);
    if (!tableRequest) {
      sendError(res, 404, "Table request not found.");
      return;
    }
    tableRequest.status = status;
    tableRequest.adminNote = cleanString(body.adminNote, 700);
    tableRequest.updatedAt = now();
    addNotification(tableRequest.userId, "table_request", `Table request ${status}`, status === "planned" ? "Your concierge request is being planned." : `Your table request is now ${status}.`);
    saveDb();
    sendJson(res, 200, { tableRequest });
    return;
  }

  const reviewMatch = pathname.match(/^\/api\/admin\/applications\/([^/]+)\/review$/);
  if (method === "POST" && reviewMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const body = await readJson(req);
    const status = cleanString(body.status, 40);
    if (!["approved", "rejected"].includes(status)) {
      sendError(res, 400, "Review status must be approved or rejected.");
      return;
    }
    const application = db.applications.find((item) => item.id === reviewMatch[1]);
    if (!application) {
      sendError(res, 404, "Application not found.");
      return;
    }
    const user = findUser(application.userId);
    application.status = status;
    application.reviewedBy = admin.id;
    application.reviewedAt = now();
    if (user) user.status = status;
    addNotification(application.userId, "application_review", `Application ${status}`, status === "approved" ? "Welcome to TableList. Your membership is approved." : "Your application was not approved at this time.");
    saveDb();
    sendJson(res, 200, { application, user: publicUser(user) });
    return;
  }

  const attendanceMatch = pathname.match(/^\/api\/admin\/invites\/([^/]+)\/attendance$/);
  if (method === "POST" && attendanceMatch) {
    const actor = requireApproved(req, res);
    if (!actor) return;
    const body = await readJson(req);
    const attendance = cleanString(body.attendance, 40);
    if (!["attended", "no_show"].includes(attendance)) {
      sendError(res, 400, "Attendance must be attended or no_show.");
      return;
    }
    const invite = db.dinnerInvites.find((item) => item.id === attendanceMatch[1]);
    if (!invite) {
      sendError(res, 404, "Invite not found.");
      return;
    }
    const dinner = db.dinners.find((item) => item.id === invite.dinnerId);
    if (!dinner || (actor.role !== "admin" && dinner.hostUserId !== actor.id)) {
      sendError(res, 403, "Only the table host can mark attendance.");
      return;
    }
    invite.status = attendance;
    invite.attended = attendance === "attended";
    invite.updatedAt = now();
    const profile = findProfile(invite.userId);
    const deposit = db.deposits.find((item) => item.dinnerInviteId === invite.id);
    if (attendance === "attended") {
      invite.depositStatus = deposit ? "refunded" : invite.depositStatus;
      if (deposit) {
        deposit.status = "refunded";
        deposit.updatedAt = now();
      }
      if (profile) profile.reputationScore = Math.min(100, Number(profile.reputationScore || 95) + 1);
    } else {
      invite.depositStatus = deposit ? "forfeited" : invite.depositStatus;
      if (deposit) {
        deposit.status = "forfeited";
        deposit.updatedAt = now();
      }
      if (profile) {
        profile.noShowCount = Number(profile.noShowCount || 0) + 1;
        profile.reputationScore = Math.max(0, Number(profile.reputationScore || 100) - 12);
      }
    }
    saveDb();
    sendJson(res, 200, { invite, profile: publicProfile(profile), deposit });
    return;
  }

  const depositMatch = pathname.match(/^\/api\/admin\/deposits\/([^/]+)\/status$/);
  if (method === "POST" && depositMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const body = await readJson(req);
    const status = cleanString(body.status, 40);
    const allowed = ["requested", "authorized", "captured", "released", "refunded", "forfeited"];
    if (!allowed.includes(status)) {
      sendError(res, 400, "Invalid deposit status.");
      return;
    }
    const deposit = db.deposits.find((item) => item.id === depositMatch[1]);
    if (!deposit) {
      sendError(res, 404, "Deposit not found.");
      return;
    }
    deposit.status = status;
    deposit.updatedAt = now();
    const invite = db.dinnerInvites.find((item) => item.id === deposit.dinnerInviteId);
    if (invite) {
      invite.depositStatus = status;
      invite.updatedAt = now();
    }
    saveDb();
    sendJson(res, 200, { deposit, invite });
    return;
  }

  const reportMatch = pathname.match(/^\/api\/admin\/reports\/([^/]+)\/status$/);
  if (method === "POST" && reportMatch) {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const body = await readJson(req);
    const status = cleanString(body.status, 40);
    if (!["open", "reviewing", "resolved", "dismissed"].includes(status)) {
      sendError(res, 400, "Invalid report status.");
      return;
    }
    const report = db.reports.find((item) => item.id === reportMatch[1]);
    if (!report) {
      sendError(res, 404, "Report not found.");
      return;
    }
    report.status = status;
    report.notes = cleanString(body.notes, 900);
    report.updatedAt = now();
    saveDb();
    sendJson(res, 200, { report });
    return;
  }

  sendError(res, 404, "API route not found.");
}

function serveStatic(req, res, parsedUrl) {
  const requested = parsedUrl.pathname === "/" ? "/index.html" : parsedUrl.pathname;
  const decoded = decodeURIComponent(requested);
  const filePath = path.normalize(path.join(PUBLIC_DIR, decoded));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  const target = fs.existsSync(filePath) && fs.statSync(filePath).isFile()
    ? filePath
    : path.join(PUBLIC_DIR, "index.html");
  const ext = path.extname(target).toLowerCase();
  const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml"
  };
  res.writeHead(200, {
    "content-type": types[ext] || "application/octet-stream",
    "cache-control": "no-store"
  });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  try {
    if (parsedUrl.pathname.startsWith("/api/")) {
      await handleApi(req, res, parsedUrl);
      return;
    }
    serveStatic(req, res, parsedUrl);
  } catch (error) {
    if (!res.headersSent) {
      sendError(res, 500, error.message || "Unexpected server error.");
    } else {
      res.end();
    }
  }
});

server.listen(PORT, () => {
  console.log(`TableList MVP running at http://localhost:${PORT}`);
  console.log(`Data file: ${DB_FILE}`);
});
