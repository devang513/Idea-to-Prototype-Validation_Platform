const express = require("express");
const router = express.Router();
const Idea = require("../models/idea");

// GET all ideas
router.get("/", async (req, res) => {
  try {
    const ideas = await Idea.find().sort({ createdAt: -1 });
    res.json(ideas);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST new idea
router.post("/", async (req, res) => {
  try {
    const idea = new Idea(req.body);
    await idea.save();
    console.log(`New idea submitted and saved to DB: ${idea.title}`);
    res.json(idea);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;