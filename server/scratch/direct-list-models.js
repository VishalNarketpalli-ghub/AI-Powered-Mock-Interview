import dotenv from 'dotenv';

dotenv.config();

const listModelsRest = async () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('Error: GEMINI_API_KEY is not defined in .env file');
    process.exit(1);
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
  console.log('Fetching model list from REST endpoint:');
  console.log(`https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSy...`);

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      console.error('REST API Error:');
      console.error('Status:', response.status);
      console.error(JSON.stringify(data, null, 2));
      return;
    }

    console.log('\nSuccess! Models available for your key:');
    if (data.models && data.models.length > 0) {
      data.models.forEach((m) => {
        console.log(`- ${m.name} (supports: ${m.supportedGenerationMethods.join(', ')})`);
      });
    } else {
      console.log('No models returned. Response payload:', data);
    }
  } catch (error) {
    console.error('Request failed:', error.message);
  }
};

listModelsRest();
