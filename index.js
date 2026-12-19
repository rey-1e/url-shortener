require("dotenv").config();
const express = require("express");
const path = require("path");
const { connectToMongoDB } = require('./connect');
const urlRoute = require("./routes/url");
const staticRoute = require("./routes/staticRouter");
const { handleGetRedirectURL, handleDeleteShortURL } = require('./controllers/url');

const app = express();
const PORT = process.env.PORT || 8000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/url-shortener";

connectToMongoDB(MONGODB_URI)
    .then(() => {
        console.log("MongoDB Connected\n");
    })
    .catch((err) => {
        console.log("MongoDB Connection Error:\n", err);
    });

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.set("view engine", "ejs");
app.set("views", path.resolve("./views"));

app.use("/url", urlRoute);
app.use("/", staticRoute);

app.get('/:shortId', handleGetRedirectURL);
app.delete('/:shortId', handleDeleteShortURL);

app.listen(PORT, () => console.log(`Server Started at ${PORT}\n`));



