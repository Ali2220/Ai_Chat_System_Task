const express = require("express");
const router = express.Router();
const { generateResponse, generateVector } = require("../services/aiService");
const Message = require("../models/Message");
const { createMemory, queryMemory } = require("../services/vectorService");

router.post("/message", async (req, res) => {
  try {
    const { userId, chatId, content } = req.body;

    // STEP 1: Current user message ka vector generate karein (Search ke liye)
    const userMessageVector = await generateVector(content);

    // STEP 2: Long-Term Memory (Pinecone) Retrieve karein
    // Hum sirf relevant matches dhoond rahe hain jo current topic se milte julte hon
    const pineConeResults = await queryMemory({
      queryVector: userMessageVector,
      limit: 5,
      metadata: {
        userId: userId,
        chatId: chatId,
        role: "user",
      },
    });

    // Pinecone data ko string mein convert karein (Assuming metadata mein 'content' saved hai)
    const longTermContext = pineConeResults.matches
      ? pineConeResults.matches
          .map((match) => match.metadata.content)
          .join("\n")
      : "";

    // STEP 3: Short-Term Memory (MongoDB) Retrieve karein
    // Last 20 messages uthayenge, sort karke reverse karein taake flow sahi rahe
    const recentMessages = await Message.find({ chat: chatId })
      .sort({ createdAt: -1 })
      .limit(20);

    const shortTermContext = recentMessages
      .reverse()
      .map((msg) => {
        return `${msg.role === "user" ? "User" : "AI"}: ${msg.content}`;
      })
      .join("\n");

    const promptWithContext = `
    Context from long-term memory (relevant past info):
    ${longTermContext}

    Recent conversation history (short-term memory):
    ${shortTermContext}

    Users new Message:
    ${content}
    `;

    const aiResponse = await generateResponse(promptWithContext);

    const userMessage = await Message.create({
      user: userId,
      chat: chatId,
      content: content,
      role: "user",
    });

    const aiMessage = await Message.create({
      user: null,
      chat: chatId,
      content: aiResponse,
      role: "model",
    });

    // create vectors for both user message and AI response

    const aiVector = await generateVector(aiResponse);

    await createMemory({
      vectors: userMessageVector,
      messageId: userMessage._id,
      metadata: {
        userId: userId,
        chatId: chatId,
        role: "user",
      },
    });

    await createMemory({
      vectors: aiVector,
      messageId: aiMessage._id,
      metadata: {
        userId: userId,
        chatId: chatId,
        role: "model",
      },
    });

    res.status(200).json({ message: "Task Done", reply: aiResponse });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
