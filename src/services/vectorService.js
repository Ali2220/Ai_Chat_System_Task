const { Pinecone } = require("@pinecone-database/pinecone");

const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

const index = pinecone.index("cohort-chatgpt");

async function createMemory({ vectors, metadata, messageId }) {
  await index.upsert([
    {
      id: messageId.toString(),
      values: vectors,
      metadata: metadata,
    },
  ]);
}

async function queryMemory({ queryVector, limit = 5, metadata }) {
  const data = await index.query({
    vector: queryVector,
    topK: limit,
    filter: metadata ? metadata : undefined,
    includeMetadata: true,
  });

  return data.matches;
}

module.exports = { createMemory, queryMemory };
