
const express = require("express");
const http = require("http");
const crypto = require("crypto");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const sessions = new Map();
const groups = new Map();

// Prevent repeated SOS alerts from the same member too frequently.
const sosCooldowns = new Map();
const SOS_COOLDOWN = 60 * 1000;

const makeToken = () => crypto.randomBytes(32).toString("hex");

app.use(express.json({ limit: "10kb" }));
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/health", (req, res) => {
  res.json({ status: "SuperTracer is running!" });
});

// Original private sharing session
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

// Create a private group
app.post("/api/groups", (req, res) => {
  const groupCode = crypto.randomBytes(24).toString("hex");
  const memberToken = makeToken();
  const memberId = crypto.randomUUID();

  const group = {
    members: new Map()
  };

  group.members.set(memberId, {
    name: "Group creator",
    token: memberToken,
    active: false,
    location: null
  });

  groups.set(groupCode, group);

  res.json({
    groupCode,
    memberId,
    memberToken
  });
});

// Join a group voluntarily
app.post("/api/groups/:code/join", (req, res) => {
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

  group.members.set(memberId, {
    name,
    token: memberToken,
    active: false,
    location: null
  });

  res.json({ memberId, memberToken });
});

function groupRoster(group) {
  return Array.from(group.members.entries()).map(([id, member]) => ({
    id,
    name: member.name,
    active: member.active,
    location: member.active ? member.location : null
  }));
}

io.on("connection", (socket) => {

  // Original private sharing
  socket.on("viewer-join", (shareCode) => {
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

  socket.on("owner-start", (data) => {
    if (!data || typeof data !== "object") return;

    const session = sessions.get(data.shareCode);

    if (!session || session.ownerToken !== data.ownerToken) return;

    session.active = true;
    session.latestLocation = null;
  });

  socket.on("location-update", (data) => {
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

  socket.on("stop-sharing", (data) => {
    if (!data || typeof data !== "object") return;

    const session = sessions.get(data.shareCode);

    if (!session || session.ownerToken !== data.ownerToken) return;

    session.active = false;
    session.latestLocation = null;

    io.to(data.shareCode).emit("sharing-stopped");
  });

  // Join and view a group
  socket.on("group-join", (data) => {
    if (!data || typeof data !== "object") return;

    const group = groups.get(data.groupCode);
    const member = group?.members.get(data.memberId);

    if (!member || member.token !== data.memberToken) {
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

  // Participant voluntarily starts sharing
  socket.on("group-member-start", (data) => {
    if (!data || typeof data !== "object") return;

    const group = groups.get(data.groupCode);
    const member = group?.members.get(data.memberId);

    if (!member || member.token !== data.memberToken) return;

    member.active = true;

    io.to("group:" + data.groupCode).emit(
      "group-members",
      groupRoster(group)
    );
  });

  // Participant sends their own location
  socket.on("group-location-update", (data) => {
    if (!data || typeof data !== "object") return;

    const group = groups.get(data.groupCode);
    const member = group?.members.get(data.memberId);

    if (
      !member ||
      member.token !== data.memberToken ||
      !member.active ||
      !Number.isFinite(data.latitude) ||
      !Number.isFinite(data.longitude) ||
      data.latitude < -90 ||
      data.latitude > 90 ||
      data.longitude < -180 ||
      data.longitude > 180
    ) return;

    member.location = {
      latitude: data.latitude,
      longitude: data.longitude
    };

    io.to("group:" + data.groupCode).emit(
      "group-members",
      groupRoster(group)
    );
  });

  // SOS EMERGENCY ALERT
  socket.on("group-sos", (data) => {
    if (!data || typeof data !== "object") return;

    const group = groups.get(data.groupCode);
    const member = group?.members.get(data.memberId);

    // Only a verified group member can send an SOS.
    if (!group || !member || member.token !== data.memberToken) {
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
      location: member.active && member.location
        ? member.location
        : null
    };

    // Alert all connected members of this group.
    io.to("group:" + data.groupCode).emit(
      "group-sos-received",
      alert
    );

    console.log("SOS ALERT received from:", member.name);
  });

  // Stop sharing without leaving the group
  socket.on("group-member-stop", (data) => {
    if (!data || typeof data !== "object") return;

    const group = groups.get(data.groupCode);
    const member = group?.members.get(data.memberId);

    if (!member || member.token !== data.memberToken) return;

    member.active = false;
    member.location = null;

    io.to("group:" + data.groupCode).emit(
      "group-members",
      groupRoster(group)
    );
  });

  // Leave group completely
  socket.on("group-member-leave", (data) => {
    if (!data || typeof data !== "object") return;

    const group = groups.get(data.groupCode);
    const member = group?.members.get(data.memberId);

    if (!member || member.token !== data.memberToken) return;

    group.members.delete(data.memberId);
    sosCooldowns.delete(data.groupCode + ":" + data.memberId);

    io.to("group:" + data.groupCode).emit(
      "group-members",
      groupRoster(group)
    );

    socket.leave("group:" + data.groupCode);
  });
});

server.listen(PORT, () => {
  console.log(`SuperTracer running on port ${PORT}`);
});
