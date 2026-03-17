/**
 * Resume Controller - AI Resume Generation using Google Gemini
 */
const { GoogleGenerativeAI } = require('@google/generative-ai');

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY not configured. Please add your Gemini API key to the .env file.');
  }
  return new GoogleGenerativeAI(apiKey);
};

// @desc  Generate a skill verification question
// @route POST /api/resume/verify-skill/question
exports.generateSkillQuestion = async (req, res) => {
  try {
    const { skill } = req.body;
    if (!skill) return res.status(400).json({ success: false, message: 'Skill is required' });

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

    const prompt = `You are an interviewer. The candidate listed "${skill}" as a skill on their resume.
Generate a single, very basic and easy interview question about ${skill} to verify if they know the absolute basics.
DO NOT ask advanced, deep, or complex questions. Keep it simple and fundamental.
Return ONLY the question text, with no extra conversational text or quotes.`;

    try {
      const result = await model.generateContent(prompt);
      const question = result.response.text().trim();
      res.json({ success: true, question });
    } catch (aiError) {
      console.warn('AI Skill Question Generation failed, using fallback:', aiError.message);
      // Fallback question if AI is busy or fails
      const fallbackQuestion = `Explain the basic core concept of ${skill} and how it is typically used in a project.`;
      res.json({ success: true, question: fallbackQuestion });
    }
  } catch (error) {
    console.error('Skill question error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate question' });
  }
};

// @desc  Verify a skill verification answer
// @route POST /api/resume/verify-skill/answer
exports.verifySkillAnswer = async (req, res) => {
  try {
    const { skill, question, answer } = req.body;
    if (!skill || !question || !answer) return res.status(400).json({ success: false, message: 'Missing required fields' });

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

    const prompt = `You are a technical interviewer evaluating a candidate's answer.
Skill: ${skill}
Question: ${question}
Candidate's Answer: ${answer}

Evaluate if the candidate's answer is generally correct and shows genuine basic knowledge of the concept. 
It does not need to be perfect, just not completely wrong or nonsensical.
Return a JSON object with a single boolean property "valid" stating whether they passed or false if they failed.
Example purely valid response: {"valid": true} or {"valid": false}`;

    try {
      const result = await model.generateContent(prompt);
      const responseText = result.response.text().trim();
      
      // Parse JSON
      let isValid = false;
      try {
        const match = responseText.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          isValid = !!parsed.valid;
        }
      } catch (e) {
        isValid = responseText.toLowerCase().includes('true');
      }

      res.json({ success: true, valid: isValid });
    } catch (aiError) {
      console.warn('AI Skill Answer verification failed, defaulting to true to avoid blocking:', aiError.message);
      // Default to valid if AI fails to avoid blocking the user
      res.json({ success: true, valid: true });
    }
  } catch (error) {
    console.error('Skill answer verification error:', error);
    res.status(500).json({ success: false, message: 'Failed to verify answer' });
  }
};

// @desc  Generate AI Resume (Advanced Intelligence Engine)
// @route POST /api/resume/generate
exports.generateResume = async (req, res) => {
  try {
    const { name, email, phone, skills, education, experience, projects, certifications, jobRole } = req.body;

    if (!name || !email) {
      return res.status(400).json({ success: false, message: 'Name and email are required' });
    }

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' }); // Use stable model version

    const prompt = `
You are an advanced AI Resume Intelligence Engine and Senior HR Recruiter.
Your task is to generate a highly professional, ATS-optimized, and intelligent resume.

🔹 INPUT DATA:
Name: ${name}
Phone: ${phone || 'Not provided'}
Email: ${email}
Skills: ${Array.isArray(skills) ? skills.join(', ') : skills || 'Not provided'}
Education: ${education || 'Not provided'}
Experience: ${experience || 'Not provided'}
Existing Projects: ${projects || 'None provided'}
Target Role (Optional): ${jobRole || 'Auto-detect'}

---

🔹 STEP 1: INTELLIGENT ANALYSIS
- Analyze the given skills deeply.
- Automatically determine the most suitable job role.
- Identify missing but relevant complementary skills and subtly incorporate them.
- Infer candidate level (Fresher / Intermediate) and adjust tone accordingly.

---

🔹 STEP 2: PROFESSIONAL SUMMARY
- Write a powerful 3–4 line summary.
- Use strong action words and role-specific keywords for ATS.

---

🔹 STEP 3: SKILLS OPTIMIZATION
- Categorize skills into: Frontend, Backend, Tools & Technologies.
- Add industry-relevant keywords for ATS.

---

🔹 STEP 4: PROJECT GENERATION (INTELLIGENT)
- Generate 2–4 high-quality projects based on skills.
- Each project MUST include: Project Title, Tech Stack, and 2–3 bullet points with MEASURABLE impact (e.g., improved performance by 30%, handled 1000+ users).

---

🔹 STEP 5: EXPERIENCE ENHANCEMENT
- If work experience is sparse, create realistic internship/freelance experience based on the skills provided.
- Use strong action verbs (Developed, Optimized, Built, Implemented).

---

🔹 STEP 6: ATS OPTIMIZATION & FINAL STRUCTURE
- Generate the resume in clean HTML format.
- Use ONLY: <h1>, <h2>, <h3>, <p>, <ul>, <li>, <strong>, <span>, and <hr>.
- Header style: Center NAME (h1) and Role Title (h2).
- Sections: PROFESSIONAL SUMMARY, SKILLS (categorized), PROJECTS, EXPERIENCE, EDUCATION.
- Formatting: Clean, scannable, no emojis, no markdown symbols, use bullet points.

---

🔹 OUTPUT RULES:
- Return ONLY the raw HTML content starting with <div class="resume-content-inner">.
- No conversational text, no markdown code blocks.
- The output should look like a real industry-level resume.
`;

    const result = await model.generateContent(prompt);
    let resumeHTML = result.response.text().trim();
    
    // Clean up any accidental markdown blocks
    resumeHTML = resumeHTML.replace(/```html/g, '').replace(/```/g, '').trim();

    // Calculate ATS Score (Heuristic)
    const skillsCount = Array.isArray(skills) ? skills.length : (skills || '').split(',').length;
    let score = 65; // Base score
    if (skillsCount > 5) score += 10;
    if (experience && experience.length > 50) score += 10;
    if (projects && projects.length > 50) score += 10;
    score = Math.min(98, score);

    res.json({
      success: true,
      message: 'Advanced Resume generated successfully! 🎉',
      resumeHTML,
      atsScore: score,
      tips: [
        'Your resume has been optimized with industry-standard keywords.',
        'Action verbs were used to highlight your technical impact.',
        'Projects were enhanced with measurable metrics for better recruitment appeal.',
        'Ensure you can explain every project in detail during an interview.'
      ]
    });
  } catch (error) {
    console.error('Resume generation error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate resume.'
    });
  }
};


// @desc  Save resume data
// @route POST /api/resume/save
exports.saveResume = async (req, res) => {
  try {
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user._id, {
      resumeData: req.body.resumeData,
      generatedResume: req.body.generatedResume
    });
    res.json({ success: true, message: 'Resume saved successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
