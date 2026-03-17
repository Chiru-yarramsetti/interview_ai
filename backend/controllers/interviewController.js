/**
 * Interview Controller - AI Interview Questions & Evaluation
 */
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Interview = require('../models/Interview');
const fs = require('fs');
const path = require('path');

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY not configured. Please add your Gemini API key to the .env file.');
  }
  return new GoogleGenerativeAI(apiKey);
};

// @desc  Start Interview - Generate 20 Questions (10 Aptitude + 10 Technical)
// @route POST /api/interview/start
exports.startInterview = async (req, res) => {
  try {
    const { jobRole, skills, previousQuestions = [] } = req.body;

    if (!skills || !jobRole) {
      return res.status(400).json({ success: false, message: 'Skills and job role are required' });
    }

    // --- 1. Load Questions from Local Data (Aptitude & Technical) ---
    let finalQuestions = [];
    let usedIds = new Set(previousQuestions.map(q => q.id || q));

    try {
        const dataPath = path.join(__dirname, '../data/questions.json');
        if (fs.existsSync(dataPath)) {
            const fileData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
            
            // A. Get 10 Aptitude Questions
            const allApt = fileData.aptitude || [];
            const availableApt = allApt.filter(q => !usedIds.has(q.id));
            const selectedApt = availableApt.sort(() => 0.5 - Math.random()).slice(0, 10);
            
            selectedApt.forEach(q => {
                finalQuestions.push({ ...q, type: 'Aptitude' });
                usedIds.add(q.id);
            });

            // B. Get 10 Technical Questions from JSON if available
            let technicalPool = [];
            const userSkills = typeof skills === 'string' 
                ? skills.split(',').map(s => s.trim().toLowerCase()) 
                : (Array.isArray(skills) ? skills.map(s => String(s).toLowerCase()) : []);
            
            if (fileData.technical) {
                userSkills.forEach(skill => {
                    // Match skill name with keys in technical object
                    const pool = fileData.technical[skill];
                    if (pool && Array.isArray(pool)) {
                        technicalPool = [...technicalPool, ...pool];
                    }
                });
            }

            // Filter out repeats
            const availableTech = technicalPool.filter(q => !usedIds.has(q.id));
            
            // Shuffle and pick up to 10
            const selectedTech = availableTech.sort(() => 0.5 - Math.random()).slice(0, 10);
            selectedTech.forEach(q => {
                finalQuestions.push({ ...q, type: 'Technical' });
                usedIds.add(q.id);
            });

            console.log(`Loaded ${selectedApt.length} Aptitude and ${selectedTech.length} Technical questions from JSON.`);
        }
    } catch (e) { 
        console.error('Error loading questions from JSON:', e.message); 
    }

    // --- 2. Fallback: Generate remaining Technical Questions using AI ---
    const remainingTechCount = 20 - finalQuestions.length;
    
    if (remainingTechCount > 0) {
        console.log(`Supplementing with ${remainingTechCount} AI tech questions...`);
        const genAI = getGeminiClient();
        const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

        const prompt = `
You are an AI technical interviewer.

Your task is to generate ${remainingTechCount} UNIQUE technical interview questions in STRICT JSON format.

INPUT:
Job Role: ${jobRole}
Skills: ${skills}

RULES:
1. Generate exactly ${remainingTechCount} UNIQUE technical questions.
2. Focus on: ${skills}.
3. Mix difficulty (easy, medium, hard).
4. Return ONLY valid JSON.
5. Avoid these questions: ${finalQuestions.map(q => q.question).join('|')}

OUTPUT FORMAT:
{
  "questions": [
    { "question": "string", "difficulty": "medium", "type": "Technical", "points": 5 }
  ]
}
`;

        try {
            const result = await model.generateContent(prompt);
            let text = result.response.text().trim();
            text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
            
            let data = JSON.parse(text);
            if (data.questions && Array.isArray(data.questions)) {
                data.questions.forEach((q, i) => {
                    if (finalQuestions.length < 20) {
                        finalQuestions.push({
                            id: `ai-${Date.now()}-${i}`,
                            question: q.question || 'No question',
                            type: 'Technical',
                            difficulty: q.difficulty || 'medium',
                            points: q.points || 5
                        });
                    }
                });
            }
        } catch (err) {
            console.error('AI tech question fallback error:', err.message);
            // Minimal hardcoded fallback if everything else fails
            if (finalQuestions.length < 20) {
                finalQuestions.push({ 
                    id: 'fallback-1',
                    question: `Explain your experience with ${skills} in a real-world project.`, 
                    difficulty: 'medium', 
                    type: 'Technical', 
                    points: 5 
                });
            }
        }
    }

    // --- 3. Final Response ---
    res.json({
      success: true,
      questions: finalQuestions.slice(0, 20),
      message: `Interview started with ${finalQuestions.filter(q => q.type === 'Aptitude').length} Aptitude and ${finalQuestions.filter(q => q.type === 'Technical').length} Technical questions.`
    });

  } catch (error) {
    console.error('Start interview error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to start interview' });
  }
};

// @desc  Submit Interview - Evaluate & Save to DB
// @route POST /api/interview/submit
exports.submitInterview = async (req, res) => {
  try {
    const { questions, answers, jobRole, skills, userId } = req.body;

    if (!questions || !answers) {
      return res.status(400).json({ success: false, message: 'Questions and answers are required' });
    }

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

    const prompt = `
You are a Senior Technical Recruiter evaluating a candidate for: ${jobRole}.
Skills: ${skills}

🔹 EVALUATE THESE 20 QUESTIONS:
${questions.map((q, i) => `
Q${i+1} (${q.type}): ${q.question}
${q.type === 'Aptitude' ? `Correct Answer Idea: ${q.idealAnswer || q.expectedAnswer || 'Logic based'}` : ''}
User Answer: ${answers[i] && answers[i].trim() ? answers[i] : 'NO ANSWER PROVIDED'}
`).join('\n\n')}

🔹 STRICT EVALUATION RULES:
1. If "User Answer" is 'NO ANSWER PROVIDED' or is empty/gibberish, score MUST be 0 for that question.
2. For Aptitude: Score 10 if the User Answer matches the logic/result of the Correct Answer Idea. Score 0 if wrong.
3. For Technical: Score 0-10 based on depth and accuracy.
4. Total Score max is 100 (Total points / 2).

🔹 OUTPUT FORMAT (STRICT JSON ONLY):
{
  "overall_score": number, 
  "question_scores": [
    { "question": "string", "score": number, "feedback": "Provide specific feedback why they got this score" }
  ],
  "strengths": ["string"],
  "weaknesses": ["string"]
}
`;

    let evaluation;
    try {
      const result = await model.generateContent(prompt);
      let text = result.response.text().trim();
      text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      evaluation = JSON.parse(text);
    } catch (err) {
      console.warn('AI Evaluation failed, using safe realistic fallback:', err.message);
      // Realistic fallback: Calculate score based on answer existence
      const fallbackScores = questions.map((q, i) => {
          const hasAnswer = answers[i] && answers[i].trim().length > 5;
          return {
              question: q.question,
              score: hasAnswer ? 5 : 0, 
              feedback: hasAnswer ? 'Answer received but AI evaluation was throttled. Partial score given.' : 'No answer provided. Score 0.'
          };
      });
      const totalScore = Math.round(fallbackScores.reduce((acc, curr) => acc + curr.score, 0) / 2);
      
      evaluation = {
        overall_score: totalScore,
        question_scores: fallbackScores,
        strengths: ['Candidate attempted the interview'],
        weaknesses: ['AI scoring temporary unavailable'],
        isFallback: true
      };
    }

    // --- DATA CLEANUP FOR MONGOOSE ---
    // Extract labels correctly from input
    const rawQuestions = Array.isArray(questions) ? questions : [];
    const sanitizedQuestions = rawQuestions.map(q => {
        // If q is just a string, convert to expected object
        if (typeof q === 'string') return { question: q, type: 'Technical', difficulty: 'medium', points: 5 };
        
        // Otherwise extract fields and ensure they are strings/numbers
        return {
            question: String(q.question || q.text || 'N/A'),
            type: String(q.type || 'Technical'),
            difficulty: String(q.difficulty || 'medium'),
            points: Number(q.points || 5)
        };
    }).filter(q => q.question !== 'N/A');

    // Ensure answers is an array of strings
    const sanitizedAnswers = (Array.isArray(answers) ? answers : []).map(a => String(a || ''));

    // Process userId for saving
    let validUserId = userId === 'guest' || !userId ? null : userId;

    // Build the evaluation object carefully
    const score = Number(evaluation.overall_score || 0);
    const sanitizedEvaluation = {
        totalScore: score,
        maxScore: 100,
        percentage: score,
        confidenceScore: Number(evaluation.confidenceScore || (score >= 70 ? 80 : 60)),
        technicalAccuracy: Number(evaluation.technicalAccuracy || (score >= 70 ? 75 : 55)),
        communicationQuality: Number(evaluation.communicationQuality || (score >= 70 ? 90 : 70)),
        overallFeedback: String(evaluation.overallFeedback || evaluation.message || (score >= 70 ? 'Passed' : 'Failed')),
        strengths: Array.isArray(evaluation.strengths) ? evaluation.strengths.map(String) : [],
        improvements: Array.isArray(evaluation.weaknesses) ? evaluation.weaknesses.map(String) : [],
        questionFeedback: (Array.isArray(evaluation.question_scores) ? evaluation.question_scores : []).map(f => ({
            question: String(f.question || 'N/A'),
            score: Number(f.score || 0),
            feedback: String(f.feedback || 'N/A')
        }))
    };

    // Create and save
    const interviewResult = new Interview({
      userId: validUserId,
      jobRole: String(jobRole),
      skills: typeof skills === 'string' ? skills.split(',').map(s => s.trim()) : (Array.isArray(skills) ? skills : []),
      questions: sanitizedQuestions,
      answers: sanitizedAnswers,
      evaluation: sanitizedEvaluation
    });

    await interviewResult.save();

    // Update User Profile scores if needed (Async but don't block response)
    if (validUserId) {
        try {
            const User = require('../models/User');
            await User.findByIdAndUpdate(validUserId, {
                $push: {
                    interviewScores: {
                        score: score,
                        totalQuestions: sanitizedQuestions.length,
                        passed: score >= 70,
                        date: new Date()
                    }
                }
            });
        } catch (uErr) { console.warn('User score update failed:', uErr.message); }
    }

    res.json({
      success: true,
      evaluation: {
        ...sanitizedEvaluation,
        evaluations: sanitizedEvaluation.questionFeedback // Compatibility with frontend
      },
      message: 'Evaluation completed successfully!'
    });
  } catch (error) {
    console.error('Submit interview error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to submit interview' });
  }
};

// @desc  Legacy endpoints (mapping for compatibility)
exports.generateQuestions = exports.startInterview;
exports.evaluateAnswers = exports.submitInterview;

// Fallback questions for scenarios where AI is unavailable
function generateFallbackQuestions(jobRole, count) {
  return [
    { question: `Describe a complex technical challenge you faced while working in ${jobRole}. How did you solve it?`, difficulty: 'medium', points: 7 },
    { question: `How do you ensure the quality and scalability of your code in a production environment?`, difficulty: 'medium', points: 7 },
    { question: `Explain your approach to learning and integrating new technologies into an existing project.`, difficulty: 'easy', points: 5 },
    { question: `Design a high-level system architecture for a real-time tracking application.`, difficulty: 'hard', points: 10 },
    { question: `How do you prioritize tasks when faced with multiple tight deadlines?`, difficulty: 'easy', points: 5 },
    { question: `Tell us about a time you had to explain a complex technical concept to a non-technical stakeholder.`, difficulty: 'medium', points: 7 }
  ].slice(0, count).map((q, i) => ({ ...q, id: i + 1, type: 'Technical' }));
}
