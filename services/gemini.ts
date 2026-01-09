
import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
    console.error("Missing VITE_GEMINI_API_KEY in environment variables");
}

const genAI = new GoogleGenerativeAI(API_KEY);

export const generateQuestionsFromResume = async (resumeText: string): Promise<string[]> => {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `
      You are an expert technical interviewer. 
      Analyze the following resume text and generate 5 specific, high-quality technical and behavioral interview questions tailored to this candidate's experience.
      
      Resume Context:
      ${resumeText.slice(0, 10000)} // Truncate to safety limit if extremely long

      Output ONLY a JSON array of strings. Do not include markdown formatting (like \`\`\`json).
      Example: ["Question 1", "Question 2", "Question 3", "Question 4", "Question 5"]
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Clean up if the model adds markdown
        const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

        try {
            const questions = JSON.parse(cleanedText);
            if (Array.isArray(questions) && questions.length > 0) {
                return questions.slice(0, 5);
            } else {
                throw new Error("Invalid format");
            }
        } catch (e) {
            console.error("Failed to parse Gemini response", e);
            // Fallback if JSON parsing fails
            return [
                "Could you tell us about your most challenging project?",
                "How do you handle technical disagreements in a team?",
                "What technologies are you most excited about right now?",
                "Describe a bug you struggled with and how you solved it.",
                "Where do you see yourself in your career in the next 3 years?"
            ];
        }

    } catch (error) {
        console.error("Error generating questions:", error);
        throw error;
    }
};
export const generateInterviewAnalysis = async (transcriptText: string, jobRole: string = "Candidate"): Promise<any> => {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `
     You are an expert technical interviewer and behavioral analyst.
     Analyze the following interview transcript for a candidate applying for the role of "${jobRole}".

     Transcript:
     ${transcriptText.slice(0, 15000)}

     Provide a comprehensive JSON summary with the following structure:
     {
       "technical_proficiency": {
         "rating": "1-10",
         "strengths": ["string"],
         "areas_for_improvement": ["string"]
       },
       "communication_skills": {
         "rating": "1-10",
         "clarity": "High/Medium/Low",
         "conciseness": "High/Medium/Low"
       },
       "behavioral_analysis": {
         "confidence": "High/Medium/Low",
         "stress_management": "string",
         "cultural_fit": "string"
       },
       "key_points_discussed": ["string"],
       "overall_summary": "string",
       "hiring_recommendation": "Strong Hire / Hire / Weak Hire / No Hire",
       "scoring_breakdown": {
          "technical": number,
          "communication": number,
          "cultural": number,
          "overall": number
       }
     }

     Output ONLY valid JSON. No markdown.
   `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

        return JSON.parse(cleanedText);

    } catch (error) {
        console.error("Error generating analysis:", error);
        return null;
    }
};
