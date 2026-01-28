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
    const pineConeResults =  await queryMemory({
        queryVector: userMessageVector,
        limit: 5,
        metadata: {
            userId: userId,
            chatId: chatId,
            role: "user",
        } 
    })

    const aiResponse = await generateResponse(content);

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

    const messageToPincone = await createMemory({
      vectors: userMessageVector,
      messageId: userMessage._id,
      metadata: {
        userId: userId,
        chatId: chatId,
        role: "user",
      },
    });

    const aiMessageToPincone = await createMemory({
      vectors: aiVector,
      messageId: aiMessage._id,
      metadata: {
        userId: userId,
        chatId: chatId,
        role: "model",
      },
    });

    res.status(200).json({message: 'Task Done'});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
