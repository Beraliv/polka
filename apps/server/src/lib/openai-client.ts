import OpenAI from 'openai';

// Constructed once at startup, like the Anthropic client. The constructor
// throws without a key, so a missing one has to be checked first.
export const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
