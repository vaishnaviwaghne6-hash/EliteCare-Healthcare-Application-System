const { GoogleGenAI } = require("@google/genai");

let ai = null;

function getGenAI() {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.warn(
        "WARN: GEMINI_API_KEY is not set — AI endpoints will run in mock mode."
      );
    }

    ai = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "elitecare-backend",
        },
      },
    });
  }

  return ai;
}

// =====================================================
// AI SYMPTOM CHECKER
// POST /api/ai/symptoms
// =====================================================

async function symptomChecker(req, res, next) {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        error: "Symptom message is required.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        reply: `This is a simulated response regarding: "${message}". Please consult a doctor if symptoms are severe.`,
        department: "General Practitioner",
        urgency: "Medium",
        isMock: true,
      });
    }

    const genAI = getGenAI();

    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents: message,
      config: {
        systemInstruction:
          "You are EliteCare's AI Medical Symptom Checker. Provide possible causes, recommended department, guidance, urgency level, and a medical disclaimer. Do not provide a definitive diagnosis.",
        temperature: 0.7,
      },
    });

    const replyText =
      response.text ||
      "Unable to formulate a response. Please rephrase your symptoms.";

    res.json({
      reply: replyText,
      department: "General Practitioner",
      urgency: "Medium",
    });
  } catch (err) {
    next(err);
  }
}

// =====================================================
// AI MEDICINE SCANNER
// POST /api/ai/scan-med
// =====================================================

async function medicineScanner(req, res, next) {
  try {
    const { medicineName, notes } = req.body;

    if (!medicineName) {
      return res.status(400).json({
        error: "medicineName is required.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        analysis: `Simulated analysis for ${medicineName}. Please refer to the packaging or consult a pharmacist.`,
        isMock: true,
      });
    }

    const genAI = getGenAI();

    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `Provide a structured general information summary for the medicine "${medicineName}". Notes: "${notes || "none"}". Include common uses, general precautions, common side effects, and safety reminders. Do not prescribe or change dosage.`,
      config: {
        systemInstruction:
          "You are EliteCare's AI medication information assistant.",
        temperature: 0.2,
      },
    });

    res.json({
      analysis: response.text || "No medication information generated.",
    });
  } catch (err) {
    next(err);
  }
}

// =====================================================
// AI CHAT ASSISTANT
// POST /api/ai/chat
// =====================================================

async function chatAssistant(req, res, next) {
  try {
    const { message, chatHistory } = req.body;

    if (!message) {
      return res.status(400).json({
        error: "message is required.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        reply: `I'm here to help with your EliteCare portal! Simulated reply to: "${message}"`,
        isMock: true,
      });
    }

    const genAI = getGenAI();

    const contents = [];

    if (Array.isArray(chatHistory)) {
      for (const turn of chatHistory.slice(-6)) {
        contents.push({
          role: turn.role === "user" ? "user" : "model",
          parts: [{ text: turn.text }],
        });
      }
    }

    contents.push({
      role: "user",
      parts: [{ text: message }],
    });

    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents,
      config: {
        systemInstruction:
          "You are EliteCare's Interactive Health Assistant. Give general health information and encourage professional medical care when appropriate. Do not provide definitive diagnoses.",
        temperature: 0.5,
      },
    });

    res.json({
      reply: response.text || "Let's try rephrasing that.",
    });
  } catch (err) {
    next(err);
  }
}

// =====================================================
// AI HEALTH RECOMMENDATIONS
// POST /api/ai/health-recommendations
// =====================================================

async function healthRecommendations(req, res, next) {
  try {
    const {
      age,
      gender,
      symptoms,
      lifestyle,
      sleepHours,
      waterIntake,
      activityLevel,
    } = req.body;

    if (!age || !symptoms) {
      return res.status(400).json({
        error: "age and symptoms are required.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        recommendations: [
          "Maintain a balanced diet.",
          "Stay adequately hydrated.",
          "Try to maintain regular physical activity.",
          "Maintain a consistent sleep schedule.",
          "Consult a healthcare professional if symptoms persist or worsen.",
        ],
        warning:
          "This is a simulated response. It is not a medical diagnosis.",
        isMock: true,
      });
    }

    const genAI = getGenAI();

    const prompt = `
Create general health recommendations based on the following information:

Age: ${age}
Gender: ${gender || "Not specified"}
Symptoms: ${Array.isArray(symptoms) ? symptoms.join(", ") : symptoms}
Lifestyle: ${lifestyle || "Not specified"}
Sleep: ${sleepHours || "Not specified"} hours
Water intake: ${waterIntake || "Not specified"}
Activity level: ${activityLevel || "Not specified"}

Provide:
1. General health recommendations
2. Lifestyle suggestions
3. Sleep recommendations
4. Hydration suggestions
5. Physical activity suggestions
6. When the user should consider consulting a doctor

Do not provide a definitive diagnosis.
`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
      config: {
        systemInstruction:
          "You are EliteCare's AI Health Recommendation Assistant. Provide safe, general wellness guidance and recommend professional medical care when appropriate.",
        temperature: 0.4,
      },
    });

    res.json({
      recommendations:
        response.text || "Unable to generate recommendations.",
      isMock: false,
    });
  } catch (err) {
    next(err);
  }
}

// =====================================================
// AI DIET PLAN
// POST /api/ai/diet-plan
// =====================================================

async function dietPlan(req, res, next) {
  try {
    const {
      age,
      gender,
      height,
      weight,
      goal,
      diet,
      allergies,
      activityLevel,
      mealsPerDay,
    } = req.body;

    if (!age || !goal || !diet) {
      return res.status(400).json({
        error: "age, goal and diet are required.",
      });
    }

    // =====================================================
    // MOCK RESPONSE
    // =====================================================

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        plans: [
          {
            id: 1,
            name: "Cardiac Safe & Balanced",
            benefit: "Lowers BP",
            description:
              "Low sodium, rich in omega-3 fatty acids, potassium and fiber.",
            keyTargets: [
              "Lowers BP",
              "Protects arterial paths",
              "Rich in fiber",
            ],
            sampleDay: [
              {
                meal: "Breakfast",
                food: "Steel-Cut Oats with Berries & Walnuts",
                calories: 290,
              },
              {
                meal: "Lunch",
                food: "Atlantic Salmon with Steamed Asparagus",
                calories: 450,
              },
              {
                meal: "Snack",
                food: "Greek Yogurt & Chia Seeds",
                calories: 220,
              },
              {
                meal: "Dinner",
                food: "Lentil Soup with Roasted Baby Carrots",
                calories: 320,
              },
            ],
            xp: 10,
          },
          {
            id: 2,
            name: "High-Protein Energy",
            benefit: "Supports endurance",
            description:
              "Protein-rich balanced meals designed to support energy and fitness.",
            keyTargets: [
              "High protein",
              "Supports endurance",
              "Balanced nutrition",
            ],
            sampleDay: [
              {
                meal: "Breakfast",
                food: "Eggs with Avocado and Greek Yogurt",
                calories: 350,
              },
              {
                meal: "Lunch",
                food: "Grilled Chicken with Green Vegetables",
                calories: 480,
              },
              {
                meal: "Snack",
                food: "Nuts and Greek Yogurt",
                calories: 220,
              },
              {
                meal: "Dinner",
                food: "Paneer with Sauteed Vegetables",
                calories: 400,
              },
            ],
            xp: 10,
          },
          {
            id: 3,
            name: "Plant-Powered Clean Eating",
            benefit: "High in fiber",
            description:
              "Plant-based meals rich in vegetables, fruits, legumes and whole grains.",
            keyTargets: [
              "Plant-based",
              "High in fiber",
              "Balanced nutrition",
            ],
            sampleDay: [
              {
                meal: "Breakfast",
                food: "Fruit Bowl with Chia Seeds",
                calories: 280,
              },
              {
                meal: "Lunch",
                food: "Quinoa Buddha Bowl with Vegetables",
                calories: 420,
              },
              {
                meal: "Snack",
                food: "Apple with Peanut Butter",
                calories: 200,
              },
              {
                meal: "Dinner",
                food: "Lentil Soup with Roasted Vegetables",
                calories: 360,
              },
            ],
            xp: 10,
          },
        ],
        user: {
          age,
          gender: gender || "Not specified",
          height: height || null,
          weight: weight || null,
          goal,
          diet,
          allergies: allergies || [],
          activityLevel: activityLevel || "Not specified",
          mealsPerDay: mealsPerDay || 3,
        },
        warning:
          "This is a simulated general wellness plan and not a medical diet prescription.",
        isMock: true,
      });
    }

    // =====================================================
    // REAL GEMINI AI
    // =====================================================

    const genAI = getGenAI();

    const prompt = `
Create 3 personalized general healthy diet plans.

User Details:
Age: ${age}
Gender: ${gender || "Not specified"}
Height: ${height || "Not specified"} cm
Weight: ${weight || "Not specified"} kg
Goal: ${goal}
Diet preference: ${diet}
Allergies: ${
      Array.isArray(allergies)
        ? allergies.join(", ")
        : allergies || "None specified"
    }
Activity level: ${activityLevel || "Not specified"}
Meals per day: ${mealsPerDay || 3}

Create exactly 3 diet plans suitable for the user's preferences.

Return ONLY valid JSON in this format:

{
  "plans": [
    {
      "id": 1,
      "name": "",
      "benefit": "",
      "description": "",
      "keyTargets": [],
      "sampleDay": [
        {
          "meal": "Breakfast",
          "food": "",
          "calories": 0
        },
        {
          "meal": "Lunch",
          "food": "",
          "calories": 0
        },
        {
          "meal": "Snack",
          "food": "",
          "calories": 0
        },
        {
          "meal": "Dinner",
          "food": "",
          "calories": 0
        }
      ],
      "xp": 10
    }
  ]
}

Important:
- Do not prescribe medical diets.
- Do not claim to treat diseases.
- Avoid all listed allergens.
- Keep the plans general wellness oriented.
`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
      config: {
        systemInstruction:
          "You are EliteCare's AI Nutrition Assistant. Provide general healthy eating suggestions. Recommend a registered dietitian or doctor for medical nutrition needs.",
        temperature: 0.5,
        responseMimeType: "application/json",
      },
    });

    let aiResult;

    try {
      aiResult = JSON.parse(response.text);
    } catch (parseError) {
      return res.status(500).json({
        error: "AI returned an invalid diet plan format.",
        rawResponse: response.text,
      });
    }

    res.json({
      plans: aiResult.plans || [],
      user: {
        age,
        gender: gender || "Not specified",
        height: height || null,
        weight: weight || null,
        goal,
        diet,
      },
      warning:
        "This is general wellness information and not a medical diet prescription.",
      isMock: false,
    });
  } catch (err) {
    next(err);
  }
}

// =====================================================
// AI WORKOUT PLAN
// POST /api/ai/workout-plan
// =====================================================

async function workoutPlan(req, res, next) {
  try {
    const {
      age,
      fitnessGoal,
      activityLevel,
      daysPerWeek,
      equipment,
      workoutDuration,
    } = req.body;

    // Required fields
    if (!age || !fitnessGoal || !activityLevel) {
      return res.status(400).json({
        error: "age, fitnessGoal and activityLevel are required.",
      });
    }

    // =====================================================
    // MOCK RESPONSE
    // Matches the frontend Active Muscular Quests UI
    // =====================================================

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        quests: [
          {
            id: 1,
            level: "BEGINNER",
            title: "Core Restoration & Cardio",
            description:
              "Breathe-controlled core activation designed to trigger safe blood flow.",
            duration: "10 mins",
            xp: 50,
            coins: 15,
          },
          {
            id: 2,
            level: "MODERATE",
            title: "Cardiac Stamina Booster",
            description:
              "Safe interval spikes in target heart thresholds tailored for oxygenation.",
            duration: "15 mins",
            xp: 80,
            coins: 25,
          },
          {
            id: 3,
            level: "ADVANCED",
            title: "High-Tension Calisthenics",
            description:
              "Isometric bodyweight postures for muscular recovery and fitness.",
            duration: "25 mins",
            xp: 120,
            coins: 40,
          },
        ],

        levelRequirement: "Level 3 Req",

        user: {
          age,
          fitnessGoal,
          activityLevel,
          daysPerWeek: daysPerWeek || 3,
          equipment: equipment || "None",
          workoutDuration: workoutDuration || "30 minutes",
        },

        warning:
          "This is a simulated general fitness plan and not a medical treatment.",

        isMock: true,
      });
    }

    // =====================================================
    // REAL GEMINI AI
    // =====================================================

    const genAI = getGenAI();

    const prompt = `
Create 3 general wellness workout quests for the following user.

User Details:
Age: ${age}
Fitness Goal: ${fitnessGoal}
Activity Level: ${activityLevel}
Days Per Week: ${daysPerWeek || 3}
Equipment: ${equipment || "None"}
Workout Duration: ${workoutDuration || "30 minutes"}

Create exactly 3 workout quests:
1. Beginner
2. Moderate
3. Advanced

Return ONLY valid JSON in this format:

{
  "quests": [
    {
      "id": 1,
      "level": "BEGINNER",
      "title": "",
      "description": "",
      "duration": "10 mins",
      "xp": 50,
      "coins": 15
    },
    {
      "id": 2,
      "level": "MODERATE",
      "title": "",
      "description": "",
      "duration": "15 mins",
      "xp": 80,
      "coins": 25
    },
    {
      "id": 3,
      "level": "ADVANCED",
      "title": "",
      "description": "",
      "duration": "25 mins",
      "xp": 120,
      "coins": 40
    }
  ],
  "levelRequirement": "Level 3 Req"
}

Important:
- Keep exercises general wellness oriented.
- Do not claim to treat or cure diseases.
- Do not provide medical treatment.
- Keep descriptions short and suitable for a fitness application.
`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
      config: {
        systemInstruction:
          "You are EliteCare's AI Fitness Assistant. Provide safe general fitness and wellness guidance.",
        temperature: 0.5,
        responseMimeType: "application/json",
      },
    });

    let aiResult;

    try {
      aiResult = JSON.parse(response.text);
    } catch (parseError) {
      return res.status(500).json({
        error: "AI returned an invalid workout plan format.",
        rawResponse: response.text,
      });
    }

    res.json({
      quests: aiResult.quests || [],
      levelRequirement: aiResult.levelRequirement || "Level 3 Req",

      user: {
        age,
        fitnessGoal,
        activityLevel,
        daysPerWeek: daysPerWeek || 3,
        equipment: equipment || "None",
        workoutDuration: workoutDuration || "30 minutes",
      },

      warning:
        "This is general wellness information and not a medical treatment.",

      isMock: false,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  symptomChecker,
  medicineScanner,
  chatAssistant,
  healthRecommendations,
  dietPlan,
  workoutPlan,
};