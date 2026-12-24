import type { Translator } from "./model";

export function dayPeriod(hour: number) {
  if (hour < 5 || hour >= 21) return "night";
  if (hour < 8) return "dawn";
  if (hour < 12) return "morning";
  if (hour < 15) return "midday";
  if (hour < 18) return "afternoon";
  return "evening";
}
export type DayPeriod = ReturnType<typeof dayPeriod>;

// Each row follows the mascot order, followed by the open-ended question.
const prompts = {
  dawn: [
    [
      "ما الذي يبدو ثقيلًا عليك مع بداية اليوم؟",
      "What feels heavy as the day begins?",
    ],
    [
      "ما أول ما يشغل بالك هذا الصباح؟",
      "What’s the first worry on your mind this morning?",
    ],
    [
      "كيف يمكن أن تبدأ يومك على مهل؟",
      "What would a slower start look like today?",
    ],
    [
      "ما الصوت الذي لاحظته في هدوء الصباح؟",
      "What sound stood out in the early quiet?",
    ],
    [
      "ما الذي تتطلّع إليه مع بداية اليوم؟",
      "What are you looking forward to today?",
    ],
    [
      "ما أول فكرة خطرت لك مع بداية اليوم؟",
      "What’s on your mind as the day begins?",
    ],
  ],
  morning: [
    [
      "ما الذي قد يخفّف عنك هذا الصباح؟",
      "What might make this morning a little easier?",
    ],
    [
      "أيّ جزء من يومك القادم يشغل بالك؟",
      "Which part of the day ahead is on your mind?",
    ],
    [
      "أيّ مهمة صباحية يمكنها الانتظار؟",
      "What could wait until later this morning?",
    ],
    [
      "ما الذي منحك هذه السكينة صباحًا؟",
      "What brought you a little quiet this morning?",
    ],
    [
      "ما الذي رسم ابتسامة على وجهك هذا الصباح؟",
      "What made you smile this morning?",
    ],
    [
      "ما الشيء الذي تودّ أن تجد له وقتًا اليوم؟",
      "What would you like to make time for today?",
    ],
  ],
  midday: [
    [
      "ما اللحظة التي تمنّيت فيها بعض الدعم اليوم؟",
      "When could you have used some support today?",
    ],
    [
      "ما الذي يشغلك الآن بشأن بقية اليوم؟",
      "What feels uncertain about the rest of today?",
    ],
    [
      "لو أخذت استراحة الآن، كيف ستقضيها؟",
      "If you had a break right now, how would you spend it?",
    ],
    [
      "كيف تحب أن تحمل هذا الهدوء إلى بقية يومك؟",
      "What might help this calm last into the afternoon?",
    ],
    [
      "ما أجمل ما حدث في النصف الأول من يومك؟",
      "What’s been the best part of your day so far?",
    ],
    [
      "كيف يسير يومك مقارنةً بما توقّعته صباحًا؟",
      "How does today compare with what you expected this morning?",
    ],
  ],
  afternoon: [
    [
      "ما الذي تتمنّى أن يفهمه أحد عن يومك حتى الآن؟",
      "What do you wish someone understood about your day so far?",
    ],
    [
      "ما الفكرة التي عادت إليك أكثر من مرة بعد الظهر؟",
      "What thought keeps coming back this afternoon?",
    ],
    [
      "ما أكثر ما استهلك طاقتك حتى الآن؟",
      "What’s taken the most energy so far today?",
    ],
    [
      "ما الذي ساعدك على التمهّل بعد الظهر؟",
      "What helped you slow down this afternoon?",
    ],
    [
      "أيّ لحظة من اليوم تودّ أن تحكيها لصديق؟",
      "Which moment from today would you share with a friend?",
    ],
    [
      "ما الذي تغيّر في مزاجك منذ الصباح؟",
      "How has your mood changed since this morning?",
    ],
  ],
  evening: [
    [
      "أيّ لحظة من اليوم ما زالت تؤلمك؟",
      "Which moment from today still hurts this evening?",
    ],
    [
      "ما الذي يصعب عليك تركه خلفك هذا المساء؟",
      "What’s hard to put down this evening?",
    ],
    [
      "بعد يومك هذا، ما نوع الراحة التي تحتاجها؟",
      "After today, what kind of rest would feel good?",
    ],
    [
      "ما الذي ساعدك على الاسترخاء هذا المساء؟",
      "What helped you unwind this evening?",
    ],
    [
      "ما اللحظة التي تودّ استعادتها من يومك؟",
      "Which moment from today would you love to relive?",
    ],
    ["ما الذي بقي في بالك من اليوم؟", "What’s stayed with you from today?"],
  ],
  night: [
    [
      "ما الكلمات التي تتمنّى سماعها الليلة؟",
      "What words would feel comforting tonight?",
    ],
    [
      "أيّ فكرة تودّ أن تتركها هنا حتى الصباح؟",
      "Which thought would you like to leave here until morning?",
    ],
    [
      "ما الذي يمكن أن ينتظر حتى تستريح؟",
      "What can wait until you’ve had some rest?",
    ],
    [
      "ما الذي تلاحظه في سكون الليل؟",
      "What do you notice in the quiet of the night?",
    ],
    [
      "ما الذكرى التي تجعلك تبتسم الليلة؟",
      "What memory makes you smile tonight?",
    ],
    [
      "ما الذي تودّ أن تكتبه في هدوء الليل؟",
      "What would you like to write about in the quiet of the night?",
    ],
  ],
} as const;

const set2: Record<DayPeriod, readonly (readonly [string, string])[]> = {
  dawn: [
    [
      "ما الذي تحتاجه كي تبدأ يومك برفق؟",
      "What would make the first hour gentler?",
    ],
    [
      "لو كتبت همًّا واحدًا قبل بدء اليوم، فماذا سيكون؟",
      "What worry would you like to put on paper before the day starts?",
    ],
    ["كيف تشعر في جسدك هذا الصباح؟", "How does your body feel as you wake up?"],
    [
      "ما التفصيل الصغير الذي لاحظته في ضوء الفجر؟",
      "What small detail caught your eye in the early light?",
    ],
    [
      "ما أول شيء تحمّست لفعله اليوم؟",
      "What’s the first thing you felt excited to do today?",
    ],
    [
      "لو اخترت كلمة لبداية يومك، فماذا تختار؟",
      "What word would you choose for the start of today?",
    ],
  ],
  morning: [
    [
      "أيّ ذكرى عادت إليك هذا الصباح؟",
      "What memory came back to you this morning?",
    ],
    [
      "ما الذي تتمنى أن تعرفه قبل أن تبدأ؟",
      "What do you wish you knew before getting started?",
    ],
    [
      "ما الذي تتمنّى لو أن أحدًا يساعدك فيه اليوم؟",
      "What could someone lend you a hand with today?",
    ],
    [
      "ما الذي فعلته على مهل هذا الصباح؟",
      "What did you take your time with this morning?",
    ],
    ["ما الذي جعل هذا الصباح مختلفًا؟", "What made this morning different?"],
    [
      "كيف تصف صباحك لشخص تحبّه؟",
      "How would you describe this morning to someone you love?",
    ],
  ],
  midday: [
    [
      "ما الذي كنت تحتاج سماعه هذا الصباح؟",
      "What did you need to hear this morning?",
    ],
    [
      "أيّ مهمة تبدو أكبر من طاقتك الآن؟",
      "Which task feels like too much right now?",
    ],
    [
      "كيف تغيّرت طاقتك منذ استيقظت؟",
      "How has your energy changed since you woke up?",
    ],
    [
      "أين تجد لحظة هدوء في منتصف يومك؟",
      "Where can you find a quiet moment at midday?",
    ],
    [
      "من جعل يومك ألطف حتى الآن؟",
      "Who made your day a little brighter so far?",
    ],
    [
      "ما أكثر ما لفت انتباهك اليوم حتى الآن؟",
      "What has caught your attention most today?",
    ],
  ],
  afternoon: [
    ["ما الذي افتقدته اليوم؟", "What have you missed today?"],
    [
      "متى لاحظت أن توتّرك ازداد اليوم؟",
      "When did you notice your tension rising today?",
    ],
    [
      "لو كان لديك نصف ساعة لنفسك، كيف تقضيها؟",
      "How would you spend half an hour to yourself?",
    ],
    [
      "أيّ مكان شعرت فيه بالراحة اليوم؟",
      "Where did you feel comfortable today?",
    ],
    [
      "ما الذي سار على نحو أفضل مما كنت تأمل؟",
      "What went even better than you hoped?",
    ],
    [
      "أيّ حديث بقي في ذهنك بعد الظهر؟",
      "Which conversation has stayed with you this afternoon?",
    ],
  ],
  evening: [
    [
      "ما الذي تودّ قوله لشخص افتقدته اليوم؟",
      "What would you say to someone you missed today?",
    ],
    [
      "ما الأمر الذي تفكّر فيه كلما هدأ المساء؟",
      "What comes to mind as the evening quiets down?",
    ],
    [
      "متى شعرت بأنك فعلت ما يكفي اليوم؟",
      "When did you feel you’d done enough for today?",
    ],
    [
      "كيف تبدو أمسيتك المثالية بعد هذا اليوم؟",
      "What would a peaceful evening look like after today?",
    ],
    [
      "من تحب أن تشكره على شيء حدث اليوم؟",
      "Who would you thank for something that happened today?",
    ],
    ["ما الذي فاجأك في يومك؟", "What surprised you today?"],
  ],
  night: [
    [
      "ما الذي لم تجد له كلمات طوال اليوم؟",
      "What couldn’t you find words for today?",
    ],
    ["ما أكثر ما يشغلك بشأن الغد؟", "What’s on your mind about tomorrow?"],
    [
      "كيف تعرف أنك بحاجة إلى الراحة الليلة؟",
      "How can you tell you need rest tonight?",
    ],
    ["ما الذي يجعل ليلتك مريحة؟", "What makes tonight feel restful?"],
    [
      "أيّ لحظة تودّ أن تتذكّرها حين تستيقظ؟",
      "What moment would you like to remember when you wake up?",
    ],
    [
      "ما آخر فكرة تودّ تدوينها الليلة؟",
      "What thought would you like to end tonight’s entry with?",
    ],
  ],
};

const set3: Record<DayPeriod, readonly (readonly [string, string])[]> = {
  dawn: [
    [
      "من تتمنى أن تجده بجوارك هذا الصباح؟",
      "Who would you like beside you this morning?",
    ],
    [
      "ما أول خطوة صغيرة قد تجعل يومك أسهل؟",
      "What small first step could make today easier?",
    ],
    [
      "ما الذي تتمنى أن يخفّ على جدولك اليوم؟",
      "What would you like to take off today’s schedule?",
    ],
    [
      "أيّ جزء من هذا الهدوء تودّ أن يرافقك اليوم؟",
      "What part of this quiet would you carry into the day?",
    ],
    [
      "كيف تحب أن تشارك أحدًا فرحتك هذا الصباح؟",
      "How would you share this morning’s joy with someone?",
    ],
    [
      "ما الذي تسمعه من حولك في هذه اللحظة؟",
      "What can you hear around you right now?",
    ],
  ],
  morning: [
    [
      "لو استطعت تغيير شيء في صباحك، فماذا تغيّر؟",
      "What would you change about this morning if you could?",
    ],
    [
      "ما الذي يقع بين يديك اليوم مهما حدث؟",
      "What’s one thing you can decide for yourself today?",
    ],
    [
      "متى كانت آخر مرة استيقظت فيها نشيطًا؟",
      "When did you last wake up feeling refreshed?",
    ],
    [
      "أيّ عادة صباحية تحب أن تكرّرها؟",
      "Which part of your morning routine would you repeat?",
    ],
    [
      "ما الشيء البسيط الذي أبهجك في بداية اليوم؟",
      "What little thing delighted you early today?",
    ],
    [
      "ما الذي تريد أن تنجزه قبل الظهر؟",
      "What would you like to finish before noon?",
    ],
  ],
  midday: [
    [
      "كيف يمكن أن تكون أرفق بنفسك بقية اليوم؟",
      "How might you be kinder to yourself this afternoon?",
    ],
    [
      "ما القرار الذي يشغل بالك في منتصف اليوم؟",
      "What decision is on your mind at midday?",
    ],
    [
      "ما الذي قد يعيد لك بعض النشاط بعد الظهر؟",
      "What might give you a little energy this afternoon?",
    ],
    [
      "ما الذي سار بسهولة أكثر مما توقّعت؟",
      "What has gone more smoothly than you expected?",
    ],
    [
      "ما الإنجاز الصغير الذي يسعدك الآن؟",
      "Which small accomplishment feels good right now?",
    ],
    [
      "ما الذي تريد أن تفعله بشكل مختلف بعد الظهر؟",
      "What would you like to do differently this afternoon?",
    ],
  ],
  afternoon: [
    [
      "ما الذي كنت تتمنى أن يسير بشكل آخر اليوم؟",
      "What did you wish had gone differently today?",
    ],
    [
      "ما السؤال الذي تودّ أن تجد له جوابًا قبل المساء؟",
      "What would you like answered before evening?",
    ],
    [
      "ما الذي يمكنك تأجيله لتلتقط أنفاسك؟",
      "What could you set aside for a breather?",
    ],
    [
      "ما الذي جعل إيقاع يومك يناسبك؟",
      "What helped you find a comfortable pace today?",
    ],
    [
      "أيّ تفصيل من بعد الظهر تودّ الاحتفاظ به؟",
      "What detail from this afternoon would you keep?",
    ],
    [
      "ما الذي تريد أن تترك له مساحة قبل المساء؟",
      "What would you like to make room for before evening?",
    ],
  ],
  evening: [
    [
      "كيف تحب أن يواسيك صديق هذا المساء؟",
      "How could a friend comfort you this evening?",
    ],
    [
      "ما الذي يساعدك على الفصل بين يومك وأمسيتك؟",
      "What helps you switch off in the evening?",
    ],
    [
      "ما الذي أخذ منك جهدًا لم يلاحظه أحد؟",
      "What took effort today that nobody saw?",
    ],
    [
      "أيّ لحظة هادئة من اليوم تودّ وصفها؟",
      "Which quiet moment from today would you describe?",
    ],
    [
      "ما الذي تودّ تكراره غدًا من يومك هذا؟",
      "What part of today would you repeat tomorrow?",
    ],
    [
      "لو كان يومك فصلًا في كتاب، فما عنوانه؟",
      "If today were a chapter, what would you call it?",
    ],
  ],
  night: [
    [
      "لو كتبت رسالة لنفسك الليلة، كيف تبدأها؟",
      "How would you start a letter to yourself tonight?",
    ],
    [
      "ما الذي قد يطمئنك في هذه اللحظة؟",
      "What might feel reassuring right now?",
    ],
    [
      "ما الذي تحتاجه لتستقبل الصباح براحة أكبر؟",
      "What would help you feel more rested by morning?",
    ],
    [
      "ما أجمل ما في هذا الوقت من الليل؟",
      "What do you like most about this time of night?",
    ],
    [
      "ما الذي تتمنى أن تحلم به الليلة؟",
      "What would you love to dream about tonight?",
    ],
    [
      "ما الذي تودّ أن تقرأه غدًا من نفسك الليلة؟",
      "What note would you leave for yourself to read tomorrow?",
    ],
  ],
};

const sets = [prompts, set2, set3];
export const promptCount = sets.length;
export function moodPrompt(
  t: Translator,
  period: DayPeriod,
  mood: number | null,
  variant = 0,
) {
  const [ar, en] = sets[variant][period][mood ?? 5];
  return t(ar, en);
}

// Freeze the selected question across redirects. Old links used a different order.
export function readPrompt(
  hash: string,
): { period: DayPeriod; mood: number; variant: number } | undefined {
  const match = /^#prompt-([0-5])-([a-z]+)(?:-([0-2]))?$/.exec(hash);
  if (match && Object.hasOwn(prompts, match[2]))
    return {
      period: match[2] as DayPeriod,
      mood: Number(match[1]),
      variant: Number(match[3] ?? 0),
    };
  const legacy = /^#prompt-([0-4])$/.exec(hash);
  if (legacy)
    return {
      period: dayPeriod(new Date().getHours()),
      variant: 0,
      mood: [4, 1, 3, 2, 0][Number(legacy[1])],
    };
}
