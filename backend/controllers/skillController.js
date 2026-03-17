/**
 * Skill Analysis Controller - ATS Score & Gap Analysis
 */
const { GoogleGenerativeAI } = require('@google/generative-ai');

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY not configured. Please add your Gemini API key to the .env file.');
  }
  return new GoogleGenerativeAI(apiKey);
};

// @desc  Analyze skill gap
// @route POST /api/skill-analysis
exports.analyzeSkills = async (req, res) => {
  try {
    const { skills, jobRole, experience } = req.body;

    if (!skills || !jobRole) {
      return res.status(400).json({ success: false, message: 'Skills and job role are required' });
    }

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

    const prompt = `
You are an expert career counselor and ATS system analyzer.

Analyze the skill gap for this candidate:
- Current Skills: ${Array.isArray(skills) ? skills.join(', ') : skills}
- Target Job Role: ${jobRole}
- Years of Experience: ${experience || '0-1'}

Provide a JSON response (ONLY valid JSON, no markdown) with this exact structure:
{
  "atsScore": <number between 40-95>,
  "matchPercentage": <number between 30-90>,
  "currentSkills": [<array of skills the candidate has that are relevant>],
  "missingSkills": [<array of important skills missing for ${jobRole}, at least 5>],
  "recommendedSkills": [<top 8 skills to learn prioritized by importance>],
  "recommendations": [<array of 4 specific action items to improve>],
  "strengths": [<array of 3 strong points based on current skills>],
  "marketDemand": "<High/Medium/Low>",
  "salaryRange": "<estimated salary range for ${jobRole}>",
  "timeToReady": "<estimated time to be job-ready with recommendations>"
}`;

    const result = await model.generateContent(prompt);
    let responseText = result.response.text().trim();

    // Clean up JSON if wrapped in markdown
    responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    let analysis;
    try {
      analysis = JSON.parse(responseText);
    } catch (parseError) {
      // Fallback analysis if JSON parsing fails
      const skillsArray = Array.isArray(skills) ? skills : skills.split(',').map(s => s.trim());
      analysis = {
        atsScore: Math.min(85, 50 + skillsArray.length * 4),
        matchPercentage: Math.min(80, 40 + skillsArray.length * 5),
        currentSkills: skillsArray,
        missingSkills: ['Docker', 'Kubernetes', 'AWS', 'System Design', 'GraphQL'],
        recommendedSkills: ['Docker', 'AWS', 'System Design', 'GraphQL', 'TypeScript', 'Redis', 'Microservices', 'CI/CD'],
        recommendations: [
          'Learn Docker and containerization',
          'Get AWS cloud certification',
          'Practice system design interviews',
          'Build 2-3 portfolio projects'
        ],
        strengths: ['Strong foundation skills', 'Relevant technical background', 'Good project experience'],
        marketDemand: 'High',
        salaryRange: '₹8-15 LPA',
        timeToReady: '2-3 months'
      };
    }

    res.json({ success: true, analysis });
  } catch (error) {
    console.error('Skill analysis error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to analyze skills' });
  }
};
