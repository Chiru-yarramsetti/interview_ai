/**
 * Portfolio Controller - AI Portfolio Website Generation
 */
const { GoogleGenerativeAI } = require('@google/generative-ai');

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY not configured. Please add your Gemini API key to the .env file.');
  }
  return new GoogleGenerativeAI(apiKey);
};

// @desc  Create AI Portfolio
// @route POST /api/portfolio/create
exports.createPortfolio = async (req, res) => {
  try {
    const { name, title, bio, skills, projects, email, github, linkedin } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    const genAI = getGeminiClient();
    const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

    const prompt = `
Create a stunning, modern developer portfolio website as a complete single HTML file for:

**Developer Details:**
- Name: ${name}
- Professional Title: ${title || 'Full Stack Developer'}
- Bio: ${bio || 'Passionate developer who loves building amazing products'}
- Skills: ${Array.isArray(skills) ? skills.join(', ') : skills || 'JavaScript, React, Node.js'}
- Projects: ${projects || 'Various web applications and tools'}
- Email: ${email || 'contact@example.com'}
- GitHub: ${github || 'github.com/developer'}
- LinkedIn: ${linkedin || 'linkedin.com/in/developer'}

**Design Requirements:**
1. Modern dark/gradient theme with purple/blue accents (#6C63FF primary, #FF3B30 secondary)
2. Smooth CSS animations and transitions
3. Mobile-first responsive design
4. Sections: Hero, About, Skills, Projects, Contact
5. Animated skill bars or tags
6. Project cards with hover effects
7. Glassmorphism cards
8. Particle or gradient background in hero
9. Smooth scroll navigation
10. Professional typography (use Google Fonts - Inter or Poppins)

**Output:**
Return a COMPLETE, self-contained HTML file with all CSS and JavaScript embedded inline.
The page should look like a real professional portfolio.
Make it visually stunning with smooth animations.
Include at least 3 sample project cards based on the skills provided.
Return ONLY the HTML file content, starting with <!DOCTYPE html>.`;

    const result = await model.generateContent(prompt);
    const portfolioHTML = result.response.text();

    // Clean up if wrapped in markdown code blocks
    const cleanHTML = portfolioHTML.replace(/```html\n?/g, '').replace(/```\n?/g, '').trim();

    res.json({
      success: true,
      message: 'Portfolio generated successfully! 🚀',
      portfolioHTML: cleanHTML
    });
  } catch (error) {
    console.error('Portfolio generation error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate portfolio'
    });
  }
};
