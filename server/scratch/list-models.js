import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const listModels = async () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('Error: GEMINI_API_KEY is not defined in .env file');
    process.exit(1);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    // Since listModels is not directly exposed on genAI in some versions of the SDK,
    // let's try calling it via fetch or model service if available.
    // In @google/generative-ai, listModels might not be directly exposed.
    // Let's try to query another common model name like 'gemini-pro' to see if that works.
    console.log('Testing gemini-pro...');
    const modelPro = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const resultPro = await modelPro.generateContent('Say hi.');
    console.log('gemini-pro Success:', resultPro.response.text());
  } catch (error) {
    console.error('gemini-pro failed:', error.message);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    console.log('Testing gemini-1.5-flash-latest...');
    const modelFlashLatest = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-latest' });
    const resultFlashLatest = await modelFlashLatest.generateContent('Say hi.');
    console.log('gemini-1.5-flash-latest Success:', resultFlashLatest.response.text());
  } catch (error) {
    console.error('gemini-1.5-flash-latest failed:', error.message);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    console.log('Testing gemini-1.5-pro...');
    const modelPro15 = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });
    const resultPro15 = await modelPro15.generateContent('Say hi.');
    console.log('gemini-1.5-pro Success:', resultPro15.response.text());
  } catch (error) {
    console.error('gemini-1.5-pro failed:', error.message);
  }
};

listModels();
