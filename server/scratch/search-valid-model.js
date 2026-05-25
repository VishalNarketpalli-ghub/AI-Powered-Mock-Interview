import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const modelsToTest = [
  'gemini-flash-latest',
  'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-3.5-flash',
  'gemini-pro-latest'
];

const testModels = async () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('Error: GEMINI_API_KEY not found');
    return;
  }
  const genAI = new GoogleGenerativeAI(apiKey);

  for (const modelName of modelsToTest) {
    console.log(`Testing model: ${modelName}...`);
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent('Say ok in one word.');
      console.log(`✅ Success for ${modelName}:`, result.response.text().trim());
      return; // Stop on first successful model!
    } catch (err) {
      console.error(`❌ Failed for ${modelName}:`, err.message.substring(0, 150));
    }
    console.log('------------------------------------');
  }
};

testModels();
