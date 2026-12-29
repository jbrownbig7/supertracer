const express = require("express");
const http = require("http");
const crypto = require("crypto");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

const sessions = new Map();
const groups = new Map();
const sosCooldowns = new Map();

const SOS_COOLDOWN = 60 * 1000;

const makeToken = () => crypto.randomBytes(32).toString("hex");

const hashToken = token =>
  crypto.createHash("sha256").update(token).digest("hex");

app.use(express.json({ limit: "10kb" }));
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/health", (req, res) => {
  res.json({ status: "SuperTracer is running!" });
});

// Supabase database connection
async function supabaseRequest(table, method, query = "", body = null, prefer = "") {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    throw new Error("Supabase environment variables are missing.");
  }

  const url =
    `${SUPABASE_URL}/rest/v1/${table}` +
    (query ? `?${query}` : "");

  const headers = {
    "apikey": SUPABASE_SECRET_KEY,
    "Authorization": `Bearer ${SUPABASE_SECRET_KEY}`,
    "Content-Type": "application/json"
  };

  if (prefer) {
    headers.Prefer = prefer;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase error: ${errorText}`);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// Load saved groups and members after a server restart
async function loadSavedGroups() {
  const savedGroups = await supabaseRequest(
    "supertracer_groups",
    "GET",
    "select=group_code"
  );

  const savedMembers = await supabaseRequest(
    "supertracer_group_members",
    "GET",
    "select=group_code,member_id,member_name,member_token_hash,sharing_status"
  );

  const savedLocations = await supabaseRequest(
    "group_last_locations",
    "GET",
    "select=group_code,member_id,member_name,latitude,longitude,last_seen_at,sharing_status"
  );

  for (const savedGroup of savedGroups || []) {
    groups.set(savedGroup.group_code, {
      members: new Map()
    });
  }

  for (const savedMember of savedMembers || []) {
    const group = groups.get(savedMember.group_code);
    if (!group) continue;

    group.members.set(savedMember.member_id, {
      name: savedMember.member_name,
      tokenHash: savedMember.member_token_hash,
      active: savedMember.sharing_status === "sharing",
      location: null
    });
  }

  for (const savedLocation of savedLocations || []) {
    const group = groups.get(savedLocation.group_code);
    const member = group?.members.get(savedLocation.member_id);

    if (!member) continue;

    if (
      Number.isFinite(Number(savedLocation.latitude)) &&
      Number.isFinite(Number(savedLocation.longitude))
    ) {
      member.location = {
        latitude: Number(savedLocation.latitude),
        longitude: Number(savedLocation.longitude)
      };
    }

    if (savedLocation.sharing_status === "sharing") {
      member.active = true;
    }
  }

  console.log(`Loaded ${groups.size} saved SuperTracer groups.`);
}

// Private location sharing
app.post("/api/sessions", (req, res) => {
  const shareCode = crypto.randomBytes(24).toString("hex");
  const ownerToken = makeToken();

  sessions.set(shareCode, {
    ownerToken,
    active: false,
    latestLocation: null
  });

  res.json({ shareCode, ownerToken });
});

// Create a persistent private group
app.post("/api/groups", async (req, res) => {
  try {
    const groupCode = crypto.randomBytes(24).toString("hex");
    const memberToken = makeToken();
    const memberId = crypto.randomUUID();

    await supabaseRequest(
      "supertracer_groups",
      "POST",
      "",
      { group_code: groupCode },
      "return=minimal"
    );

    try {
      await supabaseRequest(
        "supertracer_group_members",
        "POST",
        "",
        {
          group_code: groupCode,
          member_id: memberId,
          member_name: "Group creator",
          member_token_hash: hashToken(memberToken),
          sharing_status: "offline"
        },
        "return=minimal"
      );
    } catch (error) {
      await supabaseRequest(
        "supertracer_groups",
        "DELETE",
        `group_code=eq.${groupCode}`
      );
      throw error;
    }

    const group = { members: new Map() };

    group.members.set(memberId, {
      name: "Group creator",
      tokenHash: hashToken(memberToken),
      active: false,
      location: null
    });

    groups.set(groupCode, group);

    res.json({ groupCode, memberId, memberToken });

  } catch (error) {
    console.error("Group creation failed:", error.message);
    res.status(500).json({ error: "Could not create tracking group." });
  }
});

// Join a group voluntarily
app.post("/api/groups/:code/join", async (req, res) => {
  try {
    const group = groups.get(req.params.code);
    const name = String(req.body.name || "").trim().slice(0, 30);

    if (!group) {
      return res.status(404).json({ error: "Group not found." });
    }

    if (!name) {
      return res.status(400).json({ error: "Enter your name." });
    }

    if (group.members.size >= 30) {
      return res.status(403).json({ error: "Group is full." });
    }

    const memberId = crypto.randomUUID();
    const memberToken = makeToken();

    await supabaseRequest(
      "supertracer_group_members",
      "POST",
      "",
      {
        group_code: req.params.code,
        member_id: memberId,
        member_name: name,
        member_token_hash: hashToken(memberToken),
        sharing_status: "offline"
      },
      "return=minimal"
    );

    group.members.set(memberId, {
      name,
      tokenHash: hashToken(memberToken),
      active: false,
      location: null
    });

    res.json({ memberId, memberToken });

  } catch (error) {
    console.error("Group joining failed:", error.message);
    res.status(500).json({ error: "Could not join tracking group." });
  }
});

function groupRoster(group) {
  return Array.from(group.members.entries()).map(([id, member]) => ({
    id,
    name: member.name,
    active: member.active,
    location: member.location
  }));
}

io.on("connection", socket => {

  // Private sharing viewer
  socket.on("viewer-join", shareCode => {
    if (typeof shareCode !== "string") return;

    const session = sessions.get(shareCode);

    if (!session || !session.active) {
      socket.emit("sharing-stopped");
      return;
    }

    socket.join(shareCode);

    if (session.latestLocation) {
      socket.emit("location-update", session.latestLocation);
    }
  });

  socket.on("owner-start", data => {
    if (!data || typeof data !== "object") return;

    const session = sessions.get(data.shareCode);

    if (!session || session.ownerToken !== data.ownerToken) return;

    session.active = true;
    session.latestLocation = null;
  });

  socket.on("location-update", data => {
    if (!data || typeof data !== "object") return;

    const session = sessions.get(data.shareCode);

    if (
      !session ||
      !session.active ||
      session.ownerToken !== data.ownerToken ||
      !Number.isFinite(data.latitude) ||
      !Number.isFinite(data.longitude) ||
      data.latitude < -90 ||
      data.latitude > 90 ||
      data.longitude < -180 ||
      data.longitude > 180
    ) return;

    session.latestLocation = {
      latitude: data.latitude,
      longitude: data.longitude
    };

    socket.to(data.shareCode).emit(
      "location-update",
      session.latestLocation
    );
  });

  socket.on("stop-sharing", data => {
    if (!data || typeof data !== "object") return;

    const session = sessions.get(data.shareCode);

    if (!session || session.ownerToken !== data.ownerToken) return;

    session.active = false;
    session.latestLocation = null;

    io.to(data.shareCode).emit("sharing-stopped");
  });

  // Group membership
  socket.on("group-join", data => {
    if (!data || typeof data !== "object") return;

    const group = groups.get(data.groupCode);
    const member = group?.members.get(data.memberId);

    if (
      !member ||
      member.tokenHash !== hashToken(data.memberToken || "")
    ) {
      socket.emit("group-error", "Invalid group membership.");
      return;
    }

    socket.join("group:" + data.groupCode);

    socket.emit("group-members", groupRoster(group));

    io.to("group:" + data.groupCode).emit(
      "group-members",
      groupRoster(group)
    );
  });

  // Start voluntary location sharing
  socket.on("group-member-start", async data => {
    try {
      if (!data || typeof data !== "object") return;

      const group = groups.get(data.groupCode);
      const member = group?.members.get(data.memberId);

      if (
        !member ||
        member.tokenHash !== hashToken(data.memberToken || "")
      ) return;

      member.active = true;

      await supabaseRequest(
        "supertracer_group_members",
        "PATCH",
        `group_code=eq.${data.groupCode}&member_id=eq.${data.memberId}`,
        { sharing_status: "sharing" },
        "return=minimal"
      );

      io.to("group:" + data.groupCode).emit(
        "group-members",
        groupRoster(group)
      );

    } catch (error) {
      console.error("Sharing start failed:", error.message);
    }
  });

  // Save a member's latest location
  socket.on("group-location-update", async data => {
    try {
      if (!data || typeof data !== "object") return;

      const group = groups.get(data.groupCode);
      const member = group?.members.get(data.memberId);

      if (
        !member ||
        member.tokenHash !== hashToken(data.memberToken || "") ||
        !member.active ||
        !Number.isFinite(data.latitude) ||
        !Number.isFinite(data.longitude) ||
        data.latitude < -90 ||
        data.latitude > 90 ||
        data.longitude < -180 ||
        data.longitude > 180
      ) return;

      const location = {
        group_code: data.groupCode,
        member_id: data.memberId,
        member_name: member.name,
        latitude: data.latitude,
        longitude: data.longitude,
        last_seen_at: new Date().toISOString(),
        sharing_status: "sharing"
      };

      await supabaseRequest(
        "group_last_locations",
        "POST",
        "on_conflict=group_code,member_id",
        location,
        "resolution=merge-duplicates,return=minimal"
      );

      member.location = {
        latitude: data.latitude,
        longitude: data.longitude
      };

      io.to("group:" + data.groupCode).emit(
        "group-members",
        groupRoster(group)
      );

    } catch (error) {
      console.error("Location saving failed:", error.message);
    }
  });

  // SOS emergency alert
  socket.on("group-sos", data => {
    if (!data || typeof data !== "object") return;

    const group = groups.get(data.groupCode);
    const member = group?.members.get(data.memberId);

    if (
      !group ||
      !member ||
      member.tokenHash !== hashToken(data.memberToken || "")
    ) {
      socket.emit("group-sos-error", "SOS could not be verified.");
      return;
    }

    const cooldownKey = data.groupCode + ":" + data.memberId;
    const now = Date.now();
    const lastSOS = sosCooldowns.get(cooldownKey) || 0;

    if (now - lastSOS < SOS_COOLDOWN) {
      const secondsLeft = Math.ceil(
        (SOS_COOLDOWN - (now - lastSOS)) / 1000
      );

      socket.emit(
        "group-sos-error",
        "Please wait " + secondsLeft +
        " seconds before sending another SOS."
      );

      return;
    }

    sosCooldowns.set(cooldownKey, now);

    const alert = {
      id: crypto.randomUUID(),
      name: member.name,
      message: "EMERGENCY: This group member needs help.",
      timestamp: new Date(now).toISOString(),
      location: member.location
    };

    io.to("group:" + data.groupCode).emit(
      "group-sos-received",
      alert
    );

    console.log("SOS ALERT received from:", member.name);
  });

  // Stop sharing but retain the last known location
  socket.on("group-member-stop", async data => {
    try {
      if (!data || typeof data !== "object") return;

      const group = groups.get(data.groupCode);
      const member = group?.members.get(data.memberId);

      if (
        !member ||
        member.tokenHash !== hashToken(data.memberToken || "")
      ) return;

      member.active = false;

      await supabaseRequest(
        "supertracer_group_members",
        "PATCH",
        `group_code=eq.${data.groupCode}&member_id=eq.${data.memberId}`,
        { sharing_status: "stopped" },
        "return=minimal"
      );

      await supabaseRequest(
        "group_last_locations",
        "PATCH",
        `group_code=eq.${data.groupCode}&member_id=eq.${data.memberId}`,
        {
          sharing_status: "stopped",
          last_seen_at: new Date().toISOString()
        },
        "return=minimal"
      );

      io.to("group:" + data.groupCode).emit(
        "group-members",
        groupRoster(group)
      );

    } catch (error) {
      console.error("Sharing stop failed:", error.message);
    }
  });

  // Leave group completely
  socket.on("group-member-leave", async data => {
    try {
      if (!data || typeof data !== "object") return;

      const group = groups.get(data.groupCode);
      const member = group?.members.get(data.memberId);

      if (
        !member ||
        member.tokenHash !== hashToken(data.memberToken || "")
      ) return;

      group.members.delete(data.memberId);
      sosCooldowns.delete(data.groupCode + ":" + data.memberId);

      await supabaseRequest(
        "group_last_locations",
        "DELETE",
        `group_code=eq.${data.groupCode}&member_id=eq.${data.memberId}`
      );

      await supabaseRequest(
        "supertracer_group_members",
        "DELETE",
        `group_code=eq.${data.groupCode}&member_id=eq.${data.memberId}`
      );

      io.to("group:" + data.groupCode).emit(
        "group-members",
        groupRoster(group)
      );

      socket.leave("group:" + data.groupCode);

    } catch (error) {
      console.error("Group leaving failed:", error.message);
    }
  });
});

// Start only after saved groups have loaded
async function startServer() {
  try {
    await loadSavedGroups();
    console.log("Supabase connection successful.");
  } catch (error) {
    console.error("Supabase startup error:", error.message);
  }

  server.listen(PORT, () => {
    console.log(`SuperTracer running on port ${PORT}`);
  });
}

startServer();