import React, { useState, useEffect, useRef } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  AlertCircle,
  RefreshCw,
  HelpCircle,
  ArrowRight,
} from "lucide-react";


// ============================================================
// SAMPLE VOICE TRIGGERS
// ============================================================

const SAMPLE_VOICE_TRIGGERS = [
  "I have severe chest pain that spreads to my arm and shortness of breath.",
  "Check safe dosage for Metformin with lisinopril and are there side effects?",
  "Recommend a specialist doctor for chronic joint pain and leg swelling.",
  "What is the recommended diet plan for managing high blood pressure?",
];


// ============================================================
// COMPONENT
// ============================================================

export default function VoiceAssistance({ onAddXP }) {

  const [isListening, setIsListening] = useState(false);

  const [soundWaveActive, setSoundWaveActive] = useState(false);

  const [spokenText, setSpokenText] = useState("");

  const [aiResponse, setAiResponse] = useState(null);

  const [isFetchingResponse, setIsFetchingResponse] = useState(false);

  const [isSpeaking, setIsSpeaking] = useState(false);

  const [muteSpeak, setMuteSpeak] = useState(false);

  const [errorMessage, setErrorMessage] = useState(null);


  // ============================================================
  // REFS
  // ============================================================

  const recognitionRef = useRef(null);

  const utteranceRef = useRef(null);


  // ============================================================
  // INITIALIZE SPEECH RECOGNITION
  // ============================================================

  useEffect(() => {

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (SpeechRecognition) {

      const rec = new SpeechRecognition();

      rec.continuous = false;

      rec.interimResults = false;

      rec.lang = "en-US";


      rec.onstart = () => {

        setIsListening(true);

        setSoundWaveActive(true);

        setErrorMessage(null);

      };


      rec.onerror = (e) => {

        console.error("Speech Recognition Error:", e);

        setErrorMessage(

          e.error === "not-allowed"

            ? "Microphone access denied. Please allow microphone permission in your browser."

            : `Voice capture issue: ${e.error}`

        );

        setIsListening(false);

        setSoundWaveActive(false);

      };


      rec.onend = () => {

        setIsListening(false);

        setSoundWaveActive(false);

      };


      rec.onresult = (e) => {

        const transcript =
          e.results[0][0].transcript;

        if (transcript) {

          setSpokenText(transcript);

          handleProcessVoiceQuery(transcript);

        }

      };


      recognitionRef.current = rec;

    }


    return () => {

      if (window.speechSynthesis) {

        window.speechSynthesis.cancel();

      }

    };

  }, []);


  // ============================================================
  // START / STOP MICROPHONE
  // ============================================================

  const toggleListening = () => {

    if (window.speechSynthesis) {

      window.speechSynthesis.cancel();

      setIsSpeaking(false);

    }


    if (isListening) {

      recognitionRef.current?.stop();

    } else {

      if (!recognitionRef.current) {

        setErrorMessage(
          "Speech Recognition is not supported in this browser. Please use Google Chrome."
        );

        return;

      }

      try {

        recognitionRef.current.start();

      } catch (err) {

        console.warn(
          "Voice recognition already running:",
          err
        );

      }

    }

  };


  // ============================================================
  // PROCESS VOICE QUERY + CALL BACKEND API
  // ============================================================

  const handleProcessVoiceQuery = async (queryText) => {

    if (!queryText || !queryText.trim()) {

      return;

    }


    setIsFetchingResponse(true);

    setAiResponse(null);

    setErrorMessage(null);


    if (window.speechSynthesis) {

      window.speechSynthesis.cancel();

      setIsSpeaking(false);

    }


    try {

      const lowerQuery =
        queryText.toLowerCase();


      // ========================================================
      // DETECT SYMPTOM QUERY
      // ========================================================

      const isSymptom =

        lowerQuery.includes("pain") ||

        lowerQuery.includes("breath") ||

        lowerQuery.includes("swelling") ||

        lowerQuery.includes("chest") ||

        lowerQuery.includes("headache") ||

        lowerQuery.includes("fever") ||

        lowerQuery.includes("dizzy") ||

        lowerQuery.includes("symptom");


      // ========================================================
      // BACKEND API URL
      // ========================================================

      const url = isSymptom

        ? "http://localhost:5000/api/ai/symptoms"

        : "http://localhost:5000/api/ai/chat";


      // ========================================================
      // GET JWT TOKEN
      // Change this if your login uses another key
      // ========================================================

      const token =

        localStorage.getItem("token") ||

        localStorage.getItem("authToken") ||

        localStorage.getItem("elitecare_token");


      // ========================================================
      // API CALL
      // ========================================================

      const response = await fetch(url, {

        method: "POST",

        headers: {

          "Content-Type": "application/json",

          ...(token && {
            Authorization: `Bearer ${token}`,
          }),

        },

        body: JSON.stringify({

          message: queryText,

          chatHistory: [],

        }),

      });


      // ========================================================
      // HANDLE API ERROR
      // ========================================================

      if (!response.ok) {

        const errorData =
          await response.json().catch(() => ({}));

        console.error(
          "AI API Error:",
          errorData
        );

        throw new Error(

          errorData.error ||

          errorData.message ||

          `Server error: ${response.status}`

        );

      }


      // ========================================================
      // GET AI RESPONSE
      // ========================================================

      const data =
        await response.json();


      console.log(
        "AI Voice Response:",
        data
      );


      const reply =

        data.reply ||

        data.analysis ||

        data.response ||

        data.message ||

        "Sorry, I could not generate a response for your query.";


      setAiResponse(reply);


      // ========================================================
      // ADD XP SAFELY
      // ========================================================

      if (onAddXP) {

        onAddXP(30, 15);

      }


      // ========================================================
      // SPEAK RESPONSE
      // ========================================================

      if (!muteSpeak) {

        speakResponseText(reply);

      }

    }


    catch (err) {

      console.error(
        "Voice Assistant Error:",
        err
      );


      setErrorMessage(

        err.message ||

        "Unable to connect with AI Assistant."

      );


      const fallback =

        `I received your query: "${queryText}". ` +

        `The AI service is currently unavailable. ` +

        `Please try again or consult a healthcare professional for medical guidance.`;


      setAiResponse(fallback);


      if (!muteSpeak) {

        speakResponseText(fallback);

      }

    }


    finally {

      setIsFetchingResponse(false);

    }

  };


  // ============================================================
  // TEXT TO SPEECH
  // ============================================================

  const speakResponseText = (text) => {

    if (!window.speechSynthesis) {

      return;

    }


    const cleanText = text

      .replace(/<[^>]*>/g, "")

      .replace(/[*#_`~]/g, "")

      .trim();


    window.speechSynthesis.cancel();


    const utterance =
      new SpeechSynthesisUtterance(cleanText);


    utterance.lang = "en-US";

    utterance.rate = 1;


    utterance.onstart = () => {

      setIsSpeaking(true);

    };


    utterance.onend = () => {

      setIsSpeaking(false);

    };


    utterance.onerror = () => {

      setIsSpeaking(false);

    };


    utteranceRef.current = utterance;


    window.speechSynthesis.speak(utterance);

  };


  // ============================================================
  // PLAY / STOP SPEECH
  // ============================================================

  const toggleSpeechPlayback = () => {

    if (!window.speechSynthesis) {

      return;

    }


    if (isSpeaking) {

      window.speechSynthesis.cancel();

      setIsSpeaking(false);

    }

    else if (aiResponse) {

      speakResponseText(aiResponse);

    }

  };


  // ============================================================
  // UI
  // ============================================================

  return (

    <div className="w-full max-w-4xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-5 duration-300 text-left">


      {/* ======================================================
          INTRO HERO
      ====================================================== */}

      <div className="bg-slate-900 border border-slate-800 p-6 md:p-8 rounded-3xl text-white relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6">


        <div className="space-y-2">

          <div className="inline-flex items-center gap-1.5 bg-green-500/25 text-green-400 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-green-500/20">

            <Volume2 size={12} />

            <span>
              Interactive Voice Assist
            </span>

          </div>


          <h1 className="text-2xl md:text-3xl font-black tracking-tight flex items-center gap-2">

            AI Clinical Voice Assistant

          </h1>


          <p className="text-xs text-slate-400 max-w-xl">

            Experience hands-free healthcare queries. Speak your symptoms
            or medical questions and get AI-powered guidance instantly.

          </p>

        </div>


        {/* MUTE BUTTON */}

        <button

          onClick={() => {

            setMuteSpeak(!muteSpeak);

            if (!muteSpeak && window.speechSynthesis) {

              window.speechSynthesis.cancel();

              setIsSpeaking(false);

            }

          }}

          className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer ${
            muteSpeak

              ? "bg-slate-800 border-slate-700 text-slate-400"

              : "bg-green-600 text-white border-green-500 hover:bg-green-700"
          }`}

        >

          {muteSpeak

            ? <VolumeX size={15} />

            : <Volume2 size={15} />

          }


          <span>

            {muteSpeak

              ? "Text-only Mode"

              : "Voice-speak Active"}

          </span>

        </button>

      </div>


      {/* ======================================================
          ERROR MESSAGE
      ====================================================== */}

      {errorMessage && (

        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-xs text-amber-900 shadow-sm">

          <AlertCircle
            size={16}
            className="text-amber-600 shrink-0 mt-0.5"
          />

          <div>

            <span className="font-extrabold">

              Voice / API Note

            </span>

            <p className="leading-relaxed text-amber-800">

              {errorMessage}

            </p>

          </div>

        </div>

      )}


      {/* ======================================================
          MIC + RESPONSE AREA
      ====================================================== */}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">


        {/* MIC BOX */}

        <div className="md:col-span-4 bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col justify-between items-center text-center space-y-6">


          <span className="text-[10px] uppercase font-black tracking-widest text-[#16A34A] bg-green-50 px-3 py-1 rounded-full border border-green-200">

            {isListening

              ? "🎙️ LISTENING ACTIVE..."

              : "🎤 TOUCH MIC TO TALK"}

          </span>


          <div className="relative size-32 flex items-center justify-center">


            {soundWaveActive && (

              <>

                <div className="absolute inset-0 rounded-full bg-green-500/10 border border-green-500/20 animate-ping"></div>

                <div className="absolute inset-4 rounded-full bg-green-400/20 border border-green-400/30 animate-pulse"></div>

              </>

            )}


            <button

              onClick={toggleListening}

              className={`size-20 rounded-full flex items-center justify-center shadow-lg transition-transform duration-200 active:scale-95 cursor-pointer z-10 ${
                isListening

                  ? "bg-red-500 hover:bg-red-600 text-white animate-pulse"

                  : "bg-[#16A34A] hover:bg-[#15803d] text-white"
              }`}

            >

              {isListening

                ? <MicOff size={32} />

                : <Mic size={32} />

              }

            </button>

          </div>


          <p className="text-[11px] text-gray-400 leading-normal max-w-56 font-medium">

            {isListening

              ? "Speak clearly into your microphone now. Stop speaking when finished."

              : "Tap the green mic to start. Please allow microphone permission."}

          </p>

        </div>


        {/* RESPONSE BOX */}

        <div className="md:col-span-8 bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col justify-between space-y-6">


          <div className="space-y-4 text-left">


            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-gray-100 pb-1">

              Active Dialogue Stream

            </span>


            {/* TRANSCRIPT */}

            <div className="space-y-2">

              <label className="text-[10px] font-bold text-slate-400 uppercase block">

                Spoken Input Transcript:

              </label>


              <div className="min-h-16 p-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-mono text-slate-800 flex items-center">

                {spokenText

                  ? (

                    <p className="font-medium text-slate-900">

                      "{spokenText}"

                    </p>

                  )

                  : (

                    <span className="text-gray-400 italic">

                      "Voice transcript empty. Ask a sample query below!"

                    </span>

                  )

                }

              </div>

            </div>


            {/* AI RESPONSE */}

            <div className="space-y-2">

              <label className="text-[10px] font-bold text-slate-400 uppercase block">

                AI Clinical Assistant Advice:

              </label>


              <div className="min-h-36 p-4 bg-emerald-50/30 rounded-2xl border border-emerald-100 flex flex-col justify-between relative">


                {isFetchingResponse

                  ? (

                    <div className="py-8 flex flex-col items-center justify-center text-center space-y-2 text-slate-500 text-xs font-semibold">

                      <RefreshCw
                        className="animate-spin text-[#16A34A]"
                        size={24}
                      />

                      <span>

                        AI is analysing your query...

                      </span>

                    </div>

                  )

                  : aiResponse

                    ? (

                      <div className="space-y-4">


                        <div className="text-xs text-slate-800 leading-relaxed font-sans">

                          {aiResponse
                            .split("\n\n")
                            .map((para, k) => (

                              <p
                                key={k}
                                className="mb-2 font-medium"
                              >

                                {para}

                              </p>

                            ))}

                        </div>


                        <div className="pt-3 border-t border-emerald-100 flex items-center justify-between">


                          <span className="text-[10px] text-green-700 font-extrabold">

                            ✨ AI response generated

                          </span>


                          <button

                            onClick={toggleSpeechPlayback}

                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black border tracking-wider transition cursor-pointer flex items-center gap-1.5 ${
                              isSpeaking

                                ? "bg-amber-500 text-white border-amber-400"

                                : "bg-slate-900 hover:bg-slate-800 text-white"
                            }`}

                          >

                            <Volume2 size={12} />


                            <span>

                              {isSpeaking

                                ? "⏹️ STOP SPEAKING"

                                : "▶️ SPEAK OUT LOUD"}

                            </span>

                          </button>

                        </div>

                      </div>

                    )

                    : (

                      <div className="py-12 flex flex-col items-center justify-center text-center space-y-1 text-gray-300 italic text-xs">

                        <Sparkles
                          size={24}
                          className="text-gray-200"
                        />

                        <span>

                          AI response will appear here.

                        </span>

                      </div>

                    )

                }

              </div>

            </div>

          </div>

        </div>

      </div>


      {/* ======================================================
          SAMPLE TRIGGERS
      ====================================================== */}

      <div className="bg-slate-50 border border-slate-100 p-6 rounded-2xl text-left space-y-4">


        <h4 className="font-extrabold text-xs text-slate-700 flex items-center gap-1.5">

          <HelpCircle
            size={15}
            className="text-[#16A34A]"
          />

          <span>

            Interactive Sample Queries

          </span>

        </h4>


        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">


          {SAMPLE_VOICE_TRIGGERS.map(
            (trig, idx) => (

              <button

                key={idx}

                onClick={() => {

                  setSpokenText(trig);

                  handleProcessVoiceQuery(trig);

                }}

                className="p-3 bg-white hover:bg-green-50 border border-gray-200 hover:border-emerald-400 rounded-xl text-left text-[11px] font-medium text-slate-800 hover:text-green-700 transition flex justify-between items-center group cursor-pointer"

              >

                <span className="max-w-[85%]">

                  {trig}

                </span>


                <ArrowRight
                  size={12}
                  className="text-gray-300 group-hover:text-green-500 transform group-hover:translate-x-1 transition-transform"
                />

              </button>

            )
          )}

        </div>

      </div>

    </div>

  );

}