const { nanoid } = require("nanoid");
const URL = require("../models/url");

/**
 * Normalizes a user-supplied URL string by adding https:// when omitted and
 * verifying it parses as an http/https URL.
 */
function normalizeRedirectURL(rawUrl) {
    const trimmed = typeof rawUrl === "string" ? rawUrl.trim() : "";
    if (!trimmed) return null;

    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
        const parsed = new globalThis.URL(withProtocol);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return null;
        }
        return parsed.href;
    } catch {
        return null;
    }
}

function prefersJsonResponse(req) {
    return Boolean(
        req.is("application/json") ||
        (!req.is("application/x-www-form-urlencoded") && !req.accepts("html"))
    );
}

async function renderHomeWithError(req, res, statusCode, message) {
    const allUrls = await URL.find({}).sort({ createdAt: -1 });
    return res.status(statusCode).render("home", {
        error: message,
        urls: allUrls,
        baseUrl: `${req.protocol}://${req.get("host")}`,
    });
}

async function handleGenerateNewShortURL(req, res) {
    const body = req.body || {};
    const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
    const wantsJson = prefersJsonResponse(req);

    if (!rawUrl) {
        if (wantsJson) return res.status(400).json({ error: "url is required" });
        return renderHomeWithError(req, res, 400, "Please enter a URL to shorten.");
    }

    const redirectURL = normalizeRedirectURL(rawUrl);
    if (!redirectURL) {
        if (wantsJson) return res.status(400).json({ error: "invalid url" });
        return renderHomeWithError(req, res, 400, "Please enter a valid URL (e.g. https://example.com).");
    }

    const shortID = nanoid(8);

    await URL.create({
        shortId: shortID,
        redirectURL,
        visitHistory: [],
    });

    if (wantsJson) {
        return res.json({ id: shortID });
    }

    const allUrls = await URL.find({}).sort({ createdAt: -1 });
    return res.render("home", {
        id: shortID,
        urls: allUrls,
        baseUrl: `${req.protocol}://${req.get("host")}`,
    });
}
async function handleGetAnalytics(req, res) {
    const shortId = req.params.shortId;
    const result = await URL.findOne( {shortId});

    if (!result) return res.status(404).json({ error: "URL not found" });

    return res.json( {totalClicks: result.visitHistory.length, analytics: result.visitHistory});
}

async function handleGetRedirectURL(req, res) {
    const shortId = req.params.shortId;

    const entry = await URL.findOneAndUpdate(
        { shortId },
        {
            $push: {
                visitHistory: { timestamp: Date.now() },
            }
        }
    );

    if (!entry) {
        return res.status(404).send('URL not found');
    }

    res.redirect(entry.redirectURL);
}

async function handleDeleteShortURL(req, res) {
    const shortId = req.params.shortId;
    const result = await URL.findOneAndDelete({ shortId });

    if (!result) return res.status(404).json({ error: "URL not found" });

    return res.json({ status: "success", id: shortId });
}

module.exports = {
    handleGenerateNewShortURL,
    handleGetAnalytics,
    handleGetRedirectURL,
    handleDeleteShortURL,
}