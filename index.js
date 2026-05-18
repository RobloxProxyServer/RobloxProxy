// Copyright (c) 2024 iiPython
import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;

// List of allowed domains
const domains = [
    "apis",
    "assetdelivery",
    "avatar",
    "badges",
    "catalog",
    "chat",
    "contacts",
    "contentstore",
    "develop",
    "economy",
    "economycreatorstats",
    "followings",
    "friends",
    "games",
    "groups",
    "groupsmoderation",
    "inventory",
    "itemconfiguration",
    "locale",
    "notifications",
    "points",
    "presence",
    "privatemessages",
    "publish",
    "search",
    "thumbnails",
    "trades",
    "translations",
    "users"
];

// Catch-all route to handle proxying requests
app.all("*", async (req, res) => {
    // Split the path to extract the subdomain (e.g., /users/v1/users/1 -> "users")
    const pathSegments = req.path.split("/").filter(Boolean);
    const subdomain = pathSegments[0];

    if (!subdomain) {
        return res.status(400).json({ message: "Missing ROBLOX subdomain." });
    }

    if (!domains.includes(subdomain)) {
        return res.status(401).json({ message: "Specified subdomain is not allowed." });
    }

    // Clean up and construct forwarding headers
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
        if (value && !["host", "roblox-id", "user-agent"].includes(key.toLowerCase())) {
            headers.append(key, value);
        }
    }
    
    // Set desktop user agent to bypass restrictions
    headers.set("user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36");

    const init = {
        method: req.method,
        headers,
    };

    // Forward the request body for POST/PUT/PATCH methods
    if (req.method !== "GET" && req.method !== "HEAD") {
        init.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    }

    // Reconstruct the remaining URL path and query string
    const remainingPath = pathSegments.slice(1).join("/");
    const queryString = Object.keys(req.query).length ? `?${new URLSearchParams(req.query).toString()}` : "";
    const targetUrl = `https://${subdomain}.roblox.com/${remainingPath}${queryString}`;

    try {
        const robloxResponse = await fetch(targetUrl, init);
        const data = await robloxResponse.text();
        
        // Forward Roblox's status code and data back to the client
        res.status(robloxResponse.status).send(data);
    } catch (error) {
        res.status(500).json({ message: "Proxy internal error", error: error.message });
    }
});

// Start the persistent server process
app.listen(PORT, () => {
    console.log(`Server successfully listening on port ${PORT}`);
});
