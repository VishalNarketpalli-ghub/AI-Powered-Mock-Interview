import dotenv from 'dotenv';
import { generateAIContent } from '../providers/geminiProvider.js';
import { buildPrompt } from '../utils/promptBuilder.js';

dotenv.config();

const testFullPrompt = async () => {
  console.log('Testing full mock interview prompt assembly and generation...');
  
  const config = {
    role: 'Frontend Developer',
    difficulty: 'medium',
    techStack: ['React', 'JavaScript'],
    type: 'technical',
    questionCount: 8
  };

  const prompt = buildPrompt(config);
  console.log('\n--- Built Prompt Preview ---');
  console.log(prompt.substring(0, 300) + '...');
  console.log('----------------------------\n');

  try {
    console.log('Calling geminiProvider.generateAIContent...');
    const result = await generateAIContent(prompt);
    console.log('Success! Raw Response Length:', result.length);
    console.log('\n--- Response Preview ---');
    console.log(result.substring(0, 300) + '...');
    console.log('------------------------\n');
  } catch (error) {
    console.error('Provider call failed with error:');
    console.error('Status:', error.statusCode || error.status);
    console.error('Message:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
  }
};

testFullPrompt();
