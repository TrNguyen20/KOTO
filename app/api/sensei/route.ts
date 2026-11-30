export const runtime = 'edge';
import { GoogleGenAI, Type } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const ai = getAiClient();
    if (!ai) {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets to enable live AI Sensei analysis.',
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const {
      action,
      message,
      scenario,
      jlptLevel = 'N5',
      registerPolicy = 'Tokyo Casual Polite',
      history = [],
      lessonNumber,
      requiredGrammar = [],
      audioBase64,
      audioMimeType = 'audio/webm',
      targetJapanese,
      transcriptHint = '',
    } = body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Message input is required.' }, { status: 400 });
    }

    if (action === 'grammar_ask') {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Learner JLPT Level: ${jlptLevel}\nQuestion: ${message}`,
        config: {
          systemInstruction:
            'You are KOTO AI Sensei, an authoritative Japanese linguist and patient tutor. Provide a concise, crystal-clear explanation of the Japanese grammar question with natural Japanese examples (include kana reading in parentheses) and English translations. Keep the explanation under 160 words, structured cleanly without markdown code fences.',
        },
      });

      return NextResponse.json({
        answer: response.text ?? 'Unable to generate an explanation right now.',
      });
    }

    if (action === 'writing_evaluate') {
      const grammarList = Array.isArray(requiredGrammar) ? requiredGrammar : [];
      const lessonContext =
        typeof lessonNumber === 'number' && lessonNumber > 0
          ? `Target Minna Lesson: Lesson ${lessonNumber}. Required grammar patterns to check: ${grammarList.join(', ') || 'Lesson target pattern'}.`
          : '';

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Evaluate this Japanese learner composition for JLPT ${jlptLevel} (${registerPolicy}).\n${lessonContext}\nLearner composition:\n"${message}"`,
        config: {
          systemInstruction:
            'You are KOTO AI Sensei evaluating a Japanese learner composition. Check grammar accuracy, natural Tokyo phrasing, particle usage, and whether the learner successfully used the required lesson grammar pattern(s) if specified. Return strictly JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              naturalnessScore: { type: Type.INTEGER },
              targetGrammarUsed: {
                type: Type.BOOLEAN,
                description:
                  'True if the learner used at least one required lesson grammar pattern properly (or true if none specified).',
              },
              grammarCheckNote: {
                type: Type.STRING,
                description: 'Specific feedback about how the target lesson grammar pattern was applied or missed.',
              },
              correctedJapanese: { type: Type.STRING },
              romaji: { type: Type.STRING },
              feedback: { type: Type.STRING },
              keyTakeaway: { type: Type.STRING },
            },
            required: [
              'naturalnessScore',
              'targetGrammarUsed',
              'grammarCheckNote',
              'correctedJapanese',
              'romaji',
              'feedback',
              'keyTakeaway',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return NextResponse.json(parsed);
    }

    if (action === 'pronunciation_evaluate') {
      const target = typeof targetJapanese === 'string' && targetJapanese.trim() ? targetJapanese.trim() : message.trim();

      if (typeof audioBase64 === 'string' && audioBase64.length > 4_500_000) {
        return NextResponse.json(
          { error: 'Recorded audio clip exceeds maximum size (keep shadowing takes under 20s).' },
          { status: 413 }
        );
      }

      const promptText = [
        `Target Japanese sentence (JLPT ${jlptLevel}${lessonNumber ? `, Minna Lesson ${lessonNumber}` : ''}): "${target}"`,
        transcriptHint ? `Browser SpeechRecognition hint: "${transcriptHint}"` : '',
        'Listen carefully to the learner audio (or evaluate the captured speech transcript if audio is quiet/short). Grade honestly from 0 to 100 on mora timing (long vowels, small tsu, N), particle clarity (は/が/を/に/で/へ), and Tokyo pitch accent / sentence intonation. If the audio is silent or unrelated, give a low score and state clearly what was heard.',
      ]
        .filter(Boolean)
        .join('\n');

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (typeof audioBase64 === 'string' && audioBase64.length > 64) {
        parts.push({
          inlineData: {
            mimeType: typeof audioMimeType === 'string' && audioMimeType ? audioMimeType : 'audio/webm',
            data: audioBase64,
          },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'You are KOTO Phonetics & Pitch Accent Coach. Evaluate spoken Japanese audio honestly without inflating scores. Return strictly JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: { type: Type.INTEGER },
              moraAccuracyScore: { type: Type.INTEGER },
              particleAccuracy: { type: Type.INTEGER },
              intonationScore: { type: Type.INTEGER },
              heardJapanese: {
                type: Type.STRING,
                description: 'Japanese kana/kanji transcription of what you actually heard in the recording.',
              },
              moraFeedback: {
                type: Type.STRING,
                description: 'Concise diagnostic of mora rhythm, geminates (っ), long vowels, and clarity.',
              },
              particleFeedback: {
                type: Type.STRING,
                description: 'Concise note on whether grammatical particles were clearly articulated.',
              },
              intonationTip: {
                type: Type.STRING,
                description: 'Tokyo pitch-accent & question/statement intonation advice.',
              },
              modelTip: {
                type: Type.STRING,
                description: 'One concrete actionable adjustment for the next recording.',
              },
            },
            required: [
              'overallScore',
              'moraAccuracyScore',
              'particleAccuracy',
              'intonationScore',
              'heardJapanese',
              'moraFeedback',
              'particleFeedback',
              'intonationTip',
              'modelTip',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return NextResponse.json(parsed);
    }

    // Default: 'roleplay' or 'tutor' turn in AI Sensei Tutor
    const scenarioContext = scenario
      ? `Scenario: ${scenario.title} (${scenario.japaneseTitle}). Persona: ${scenario.persona}. Setting: ${scenario.setting}.`
      : 'Scenario: Retro Kissaten Rengetsu in Tokyo. Persona: Master Tanaka (62), polite hospitality register.';

    const historyText = Array.isArray(history)
      ? history
          .slice(-6)
          .map((turn: { role: string; text: string }) => `${turn.role === 'user' ? 'Learner' : 'Sensei'}: ${turn.text}`)
          .join('\n')
      : '';

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `${scenarioContext}\nJLPT Level: ${jlptLevel}\nRegister Policy: ${registerPolicy}\nRecent conversation:\n${historyText}\n\nLearner just said: "${message}"`,
      config: {
        systemInstruction:
          'You are KOTO AI Sensei acting in-character for a Japanese roleplay while providing immediate morphological and sociolinguistic diagnostics on what the learner just said. Respond naturally in Japanese appropriate to the scenario and JLPT level. Return strictly JSON.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyJapanese: {
              type: Type.STRING,
              description: 'In-character Japanese reply without furigana markup.',
            },
            replyRomaji: {
              type: Type.STRING,
              description: 'Natural Hepburn romaji for the reply.',
            },
            replyEnglish: {
              type: Type.STRING,
              description: 'Natural English translation of the reply.',
            },
            pedagogicalHint: {
              type: Type.STRING,
              description: 'Short helpful cue for what the learner can say next.',
            },
            naturalnessScore: {
              type: Type.INTEGER,
              description: 'Score 0-100 evaluating naturalness and grammar of the learner utterance.',
            },
            pitchAssessment: {
              type: Type.STRING,
              description: 'Short pitch/register note e.g. "Teineigo Verified" or "Flat Heiban Pitch".',
            },
            cultureNote: {
              type: Type.STRING,
              description: 'Concise 1-2 sentence sociolinguistic or etiquette insight.',
            },
            betterAlternative: {
              type: Type.STRING,
              description: 'A slightly more natural Tokyo native phrasing if helpful, or confirmation.',
            },
            suggestedReplies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  jp: { type: Type.STRING },
                  en: { type: Type.STRING },
                },
                required: ['jp', 'en'],
              },
            },
            morphologyTokens: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  surface: { type: Type.STRING },
                  reading: { type: Type.STRING },
                  partOfSpeech: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['surface', 'reading', 'partOfSpeech', 'explanation'],
              },
            },
          },
          required: [
            'replyJapanese',
            'replyRomaji',
            'replyEnglish',
            'pedagogicalHint',
            'naturalnessScore',
            'pitchAssessment',
            'cultureNote',
            'betterAlternative',
            'suggestedReplies',
            'morphologyTokens',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Gemini API route error:', error);
    const message = error instanceof Error ? error.message : 'Unexpected server error calling AI Sensei.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
