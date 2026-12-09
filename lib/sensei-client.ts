'use client';

import { GenerateContentParameters, Type } from '@google/genai';
import {
  classifyGeminiError,
  createBrowserGeminiClient,
  FALLBACK_TEXT_MODEL,
  getStoredGeminiKey,
  isGeminiModelNotFoundError,
  PRIMARY_TEXT_MODEL,
} from '@/lib/gemini-key';
import { UiLocale } from '@/lib/koto-i18n';

export interface SenseiApiResponse<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  code?: 'missing_key' | 'invalid_key' | 'quota' | 'network' | 'bad_request' | 'unknown';
  data: T & { error?: string };
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function generateWithFallback(
  apiKey: string,
  params: Omit<GenerateContentParameters, 'model'>
) {
  const ai = await createBrowserGeminiClient(apiKey);
  try {
    return await ai.models.generateContent({
      model: PRIMARY_TEXT_MODEL,
      ...params,
    });
  } catch (err) {
    if (isGeminiModelNotFoundError(err)) {
      return await ai.models.generateContent({
        model: FALLBACK_TEXT_MODEL,
        ...params,
      });
    }
    throw err;
  }
}

export async function postSenseiApi<T = Record<string, unknown>>(
  payload: Record<string, unknown>,
  uiLocale: UiLocale = 'vi'
): Promise<SenseiApiResponse<T>> {
  const isVi = uiLocale === 'vi';
  const apiKey = getStoredGeminiKey();

  if (!apiKey) {
    return {
      ok: false,
      status: 401,
      code: 'missing_key',
      data: {
        error: isVi
          ? 'AI Sensei chưa được kích hoạt. Vui lòng nhập Gemini API Key cá nhân ở Cài đặt hoặc popup kích hoạt để sử dụng.'
          : 'AI Sensei is inactive. Enter your personal Gemini API key in Settings or the activation popup to unlock.',
      } as T & { error?: string },
    };
  }

  const action = typeof payload.action === 'string' ? payload.action : 'roleplay';
  const message = typeof payload.message === 'string' ? payload.message : '';
  const jlptLevel = typeof payload.jlptLevel === 'string' ? payload.jlptLevel : 'N5';
  const registerPolicy =
    typeof payload.registerPolicy === 'string' ? payload.registerPolicy : 'Tokyo Casual Polite';
  const lessonNumber = typeof payload.lessonNumber === 'number' ? payload.lessonNumber : undefined;
  const requiredGrammar = Array.isArray(payload.requiredGrammar) ? payload.requiredGrammar : [];
  const audioBase64 = typeof payload.audioBase64 === 'string' ? payload.audioBase64 : undefined;
  const audioMimeType =
    typeof payload.audioMimeType === 'string' && payload.audioMimeType
      ? payload.audioMimeType
      : 'audio/webm';
  const targetJapanese =
    typeof payload.targetJapanese === 'string' ? payload.targetJapanese : undefined;
  const transcriptHint =
    typeof payload.transcriptHint === 'string' ? payload.transcriptHint : '';
  const scenario =
    payload.scenario && typeof payload.scenario === 'object'
      ? (payload.scenario as {
          title?: string;
          titleVi?: string;
          japaneseTitle?: string;
          persona?: string;
          personaVi?: string;
          setting?: string;
          settingVi?: string;
        })
      : undefined;
  const history = Array.isArray(payload.history) ? payload.history : [];
  const lessonContext =
    payload.lessonContext && typeof payload.lessonContext === 'object'
      ? (payload.lessonContext as {
          lessonNumber?: number;
          titleJp?: string;
          titleVi?: string;
          titleEn?: string;
          grammarPoints?: string[];
          vocabSample?: string[];
        })
      : undefined;
  const goals = Array.isArray(payload.goals) ? payload.goals : [];

  const explanationLang = isVi ? 'Vietnamese (tiếng Việt tự nhiên, dễ hiểu)' : 'English';
  const hasValidAudio = typeof audioBase64 === 'string' && audioBase64.length > 64;

  if (typeof audioBase64 === 'string' && audioBase64.length > 4_500_000) {
    return {
      ok: false,
      status: 413,
      code: 'bad_request',
      data: {
        error: isVi
          ? 'Đoạn ghi âm vượt quá dung lượng cho phép (hãy giữ dưới 20 giây).'
          : 'Recorded audio clip exceeds maximum size (keep voice takes under 20s).',
      } as T & { error?: string },
    };
  }

  const safeMessage = message.trim();
  const canAcceptAudioOnly =
    hasValidAudio &&
    (action === 'roleplay' || action === 'tutor' || action === 'pronunciation_evaluate');

  if ((!safeMessage && !canAcceptAudioOnly) || safeMessage.length > 4000) {
    return {
      ok: false,
      status: 400,
      code: 'bad_request',
      data: {
        error: isVi
          ? 'Vui lòng nhập nội dung câu hỏi hoặc thu âm giọng nói hợp lệ.'
          : 'Valid message or voice input is required.',
      } as T & { error?: string },
    };
  }

  try {
    if (action === 'grammar_ask') {
      const response = await generateWithFallback(apiKey, {
        contents: `Learner JLPT Level: ${jlptLevel}\nLearner UI Language: ${explanationLang}\nQuestion: ${safeMessage}`,
        config: {
          systemInstruction: `You are KOTO AI Sensei, an authoritative Japanese linguist and patient tutor. Provide a concise, crystal-clear explanation in ${explanationLang} of the Japanese grammar question with natural Japanese examples (include kana reading in parentheses) and ${explanationLang} translations. Keep the explanation under 180 words, structured cleanly without markdown code fences.`,
        },
      });

      return {
        ok: true,
        status: 200,
        data: {
          answer:
            response.text ??
            (isVi
              ? 'Hiện chưa thể tạo giải thích, vui lòng thử lại.'
              : 'Unable to generate an explanation right now.'),
        } as unknown as T & { error?: string },
      };
    }

    if (action === 'writing_evaluate') {
      const grammarList = requiredGrammar.map((g) => String(g));
      const lessonInfo =
        typeof lessonNumber === 'number' && lessonNumber > 0
          ? `Target Minna Lesson: Lesson ${lessonNumber}. Required grammar patterns to check: ${grammarList.join(', ') || 'Lesson target pattern'}.`
          : '';

      const response = await generateWithFallback(apiKey, {
        contents: `Evaluate this Japanese learner composition for JLPT ${jlptLevel} (${registerPolicy}).\nExplanation language: ${explanationLang}.\n${lessonInfo}\nLearner composition:\n"${safeMessage}"`,
        config: {
          systemInstruction: `You are KOTO AI Sensei evaluating a Japanese learner composition. Check grammar accuracy, natural Tokyo phrasing, particle usage, and whether the learner successfully used the required lesson grammar pattern(s) if specified. Write grammarCheckNote, feedback, and keyTakeaway in ${explanationLang}. Return strictly JSON.`,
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
                description: `Specific feedback in ${explanationLang} about how the target lesson grammar pattern was applied or missed.`,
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

      const parsed = JSON.parse(stripJsonFences(response.text ?? '{}'));
      return {
        ok: true,
        status: 200,
        data: parsed as T & { error?: string },
      };
    }

    if (action === 'pronunciation_evaluate') {
      const target = targetJapanese?.trim() ? targetJapanese.trim() : safeMessage;
      const promptText = [
        `Target Japanese sentence (JLPT ${jlptLevel}${lessonNumber ? `, Minna Lesson ${lessonNumber}` : ''}): "${target}"`,
        `Feedback language: ${explanationLang}.`,
        transcriptHint ? `Browser SpeechRecognition hint: "${transcriptHint}"` : '',
        `Listen carefully to the learner audio (or evaluate the captured speech transcript if audio is quiet/short). Grade honestly from 0 to 100 on mora timing (long vowels, small tsu, N), particle clarity (は/が/を/に/で/へ), and Tokyo pitch accent / sentence intonation. If the audio is silent or unrelated, give a low score and state clearly what was heard. Write all diagnostic feedback fields in ${explanationLang}.`,
      ]
        .filter(Boolean)
        .join('\n');

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (hasValidAudio && audioBase64) {
        parts.push({
          inlineData: {
            mimeType: audioMimeType,
            data: audioBase64,
          },
        });
      }
      parts.push({ text: promptText });

      const response = await generateWithFallback(apiKey, {
        contents: { parts },
        config: {
          systemInstruction: `You are KOTO Phonetics & Pitch Accent Coach. Evaluate spoken Japanese audio honestly without inflating scores. Provide moraFeedback, particleFeedback, intonationTip, and modelTip in ${explanationLang}. Return strictly JSON.`,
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
                description:
                  'Japanese kana/kanji transcription of what you actually heard in the recording.',
              },
              moraFeedback: {
                type: Type.STRING,
                description: `Concise diagnostic in ${explanationLang} of mora rhythm, geminates (っ), long vowels, and clarity.`,
              },
              particleFeedback: {
                type: Type.STRING,
                description: `Concise note in ${explanationLang} on whether grammatical particles were clearly articulated.`,
              },
              intonationTip: {
                type: Type.STRING,
                description: `Tokyo pitch-accent & question/statement intonation advice in ${explanationLang}.`,
              },
              modelTip: {
                type: Type.STRING,
                description: `One concrete actionable adjustment in ${explanationLang} for the next recording.`,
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

      const parsed = JSON.parse(stripJsonFences(response.text ?? '{}'));
      return {
        ok: true,
        status: 200,
        data: parsed as T & { error?: string },
      };
    }

    // Default: 'roleplay' or 'tutor' turn in AI Sensei Tutor
    const scenarioContext = scenario
      ? `Scenario: ${(isVi ? scenario.titleVi || scenario.title : scenario.title) ?? ''} (${scenario.japaneseTitle ?? ''}). Persona: ${(isVi ? scenario.personaVi || scenario.persona : scenario.persona) ?? ''}. Setting: ${(isVi ? scenario.settingVi || scenario.setting : scenario.setting) ?? ''}.`
      : 'Scenario: Retro Kissaten Rengetsu in Tokyo. Persona: Master Tanaka (62), polite hospitality register.';

    const lessonPromptBlock = lessonContext
      ? [
          `Active Minna Lesson: Lesson ${lessonContext.lessonNumber} — ${lessonContext.titleJp || ''} (${isVi ? lessonContext.titleVi || lessonContext.titleEn : lessonContext.titleEn || ''})`,
          Array.isArray(lessonContext.grammarPoints) && lessonContext.grammarPoints.length > 0
            ? `Lesson Grammar Targets (actively weave these into the conversation & gently coach the learner to practice them): ${lessonContext.grammarPoints.join(' | ')}`
            : '',
          Array.isArray(lessonContext.vocabSample) && lessonContext.vocabSample.length > 0
            ? `Lesson Vocabulary Bank (prefer using words from this list): ${lessonContext.vocabSample.join(', ')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '';

    const goalsPromptBlock =
      goals.length > 0
        ? `Communicative Goals for this scenario (evaluate the full conversation including the learner's newest message, and return EVERY goal id that has now been demonstrated):\n${goals
            .map((raw) => {
              const g = raw as { id: string; jp: string; en?: string; vi?: string; done?: boolean };
              return `- id="${g.id}": ${g.jp} (${isVi ? g.vi || g.en || '' : g.en || ''}) [alreadyCompleted=${Boolean(g.done)}]`;
            })
            .join('\n')}`
        : '';

    const historyText = history
      .slice(-8)
      .map((raw) => {
        const turn = raw as { role?: string; text?: string };
        return `${turn.role === 'user' ? 'Learner' : 'Sensei'}: ${turn.text ?? ''}`;
      })
      .join('\n');

    const learnerTurnDescriptor = hasValidAudio
      ? [
          'The learner responded using their microphone (see attached audio clip).',
          transcriptHint.trim()
            ? `Browser SpeechRecognition rough hint (verify against actual audio): "${transcriptHint.trim()}"`
            : '',
          safeMessage && safeMessage !== '[voice]'
            ? `Optional learner note: "${safeMessage}"`
            : '',
          'Transcribe accurately in natural Japanese (kanji/kana) what the learner actually spoke into transcribedUserJapanese, evaluate both their spoken grammar/naturalness and clarity, then reply in-character.',
        ]
          .filter(Boolean)
          .join('\n')
      : `Learner just said (typed): "${safeMessage}"\nSet transcribedUserJapanese to the clean Japanese text the learner entered.`;

    const roleplayPromptText = [
      scenarioContext,
      lessonPromptBlock,
      goalsPromptBlock,
      `JLPT Level: ${jlptLevel}`,
      `Register Policy: ${registerPolicy}`,
      `Explanation Language: ${explanationLang}`,
      `Recent conversation:\n${historyText}`,
      learnerTurnDescriptor,
    ]
      .filter(Boolean)
      .join('\n\n');

    const roleplayParts: Array<
      { inlineData: { mimeType: string; data: string } } | { text: string }
    > = [];
    if (hasValidAudio && audioBase64) {
      roleplayParts.push({
        inlineData: {
          mimeType: audioMimeType,
          data: audioBase64,
        },
      });
    }
    roleplayParts.push({ text: roleplayPromptText });

    const response = await generateWithFallback(apiKey, {
      contents: { parts: roleplayParts },
      config: {
        systemInstruction: `You are KOTO AI Sensei acting in-character for a Japanese roleplay while providing immediate morphological and sociolinguistic diagnostics on what the learner just said. Respond naturally in Japanese appropriate to the scenario, JLPT level, and the learner's active Minna lesson vocabulary/grammar targets. ALL non-Japanese explanatory fields (replyEnglish translation, pedagogicalHint, pitchAssessment, cultureNote, betterAlternative, suggestedReplies[].en glosses, morphologyTokens[].partOfSpeech & explanation, and mistakeSummary) MUST be written in ${explanationLang}. Check Communicative Goals accurately and return their exact IDs in completedGoalIds when the learner genuinely completes them. Return strictly JSON.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcribedUserJapanese: {
              type: Type.STRING,
              description:
                'Natural Japanese transcription (kanji/kana) of what the learner spoke in audio, or the clean typed Japanese message.',
            },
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
              description: `Natural ${explanationLang} translation of the reply.`,
            },
            pedagogicalHint: {
              type: Type.STRING,
              description: `Short helpful cue in ${explanationLang} for what the learner can say next using the active lesson pattern.`,
            },
            naturalnessScore: {
              type: Type.INTEGER,
              description: 'Score 0-100 evaluating naturalness and grammar of the learner utterance.',
            },
            pitchAssessment: {
              type: Type.STRING,
              description: `Short pitch/register tag in ${explanationLang}, e.g. "Lịch sự chuẩn (Teineigo)" or "Flat Heiban Pitch".`,
            },
            cultureNote: {
              type: Type.STRING,
              description: `Concise 1-2 sentence sociolinguistic or grammar note in ${explanationLang}.`,
            },
            betterAlternative: {
              type: Type.STRING,
              description: `A slightly more natural Tokyo native phrasing with ${explanationLang} note, or confirmation.`,
            },
            mistakeSummary: {
              type: Type.STRING,
              description: `If the learner made a particle, conjugation, or vocabulary error in this turn, summarize the exact error and fix in 1 concise ${explanationLang} sentence so it can be logged in their mistake notebook. Otherwise return an empty string "".`,
            },
            completedGoalIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Exact IDs from the provided Communicative Goals list that the learner has satisfied up to and including this turn.',
            },
            suggestedReplies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  jp: { type: Type.STRING },
                  en: {
                    type: Type.STRING,
                    description: `Gloss/meaning of this suggested Japanese reply in ${explanationLang}.`,
                  },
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
                  explanation: {
                    type: Type.STRING,
                    description: `Explanation of this word/particle in ${explanationLang}.`,
                  },
                },
                required: ['surface', 'reading', 'partOfSpeech', 'explanation'],
              },
            },
          },
          required: [
            'transcribedUserJapanese',
            'replyJapanese',
            'replyRomaji',
            'replyEnglish',
            'pedagogicalHint',
            'naturalnessScore',
            'pitchAssessment',
            'cultureNote',
            'betterAlternative',
            'mistakeSummary',
            'completedGoalIds',
            'suggestedReplies',
            'morphologyTokens',
          ],
        },
      },
    });

    const parsed = JSON.parse(stripJsonFences(response.text ?? '{}'));
    return {
      ok: true,
      status: 200,
      data: parsed as T & { error?: string },
    };
  } catch (err) {
    const classified = classifyGeminiError(err, uiLocale);
    return {
      ok: false,
      status: classified.status,
      code:
        classified.code === 'invalid_key'
          ? 'invalid_key'
          : classified.code === 'quota'
            ? 'quota'
            : classified.code === 'network'
              ? 'network'
              : 'unknown',
      data: {
        error: classified.message,
      } as T & { error?: string },
    };
  }
}
