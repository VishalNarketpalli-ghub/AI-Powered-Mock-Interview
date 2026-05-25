import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const testGemini = async () => {
  const apiKey = process.env.GEMINI_API_KEY;
  console.log('Using GEMINI_API_KEY:', apiKey ? `${apiKey.substring(0, 5)}...${apiKey.substring(apiKey.length - 5)}` : 'MISSING');

  if (!apiKey) {
    console.error('Error: GEMINI_API_KEY is not defined in .env file');
    process.exit(1);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    
    console.log('Sending test prompt to Gemini...');
    const result = await model.generateContent('Say hello world in 3 words.');
    console.log('Success! Response from Gemini:');
    console.log(result.response.text());
  } catch (error) {
    console.error('Gemini API test failed:');
    console.error('Status/Code/Message:', error.status, error.code, error.message);
    if (error.stack) {
      console.error(error.stack);
    }
  }
};

testGemini();
