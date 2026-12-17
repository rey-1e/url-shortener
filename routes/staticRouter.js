const express = require("express");
const URL = require("../models/url");

const router = express.Router();

router.get("/", async (req, res) => {
    const allUrls = await URL.find({}).sort({ createdAt: -1 });
    return res.render("home", {
        urls: allUrls,
        baseUrl: `${req.protocol}://${req.get("host")}`,
    });
});

module.exports = router;
